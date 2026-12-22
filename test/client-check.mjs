// Static self-check for tools/dsh-agy-panel/client.js (employee center client UI).
// Run: node test/client-check.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const file = path.resolve(here, '..', 'client.js')
// Normalize CRLF -> LF for the static string assertions below. The source file
// itself keeps its original line endings (no whole-file rewrite).
const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const results = []
let failed = 0
function check(name, ok, detail) {
  results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''))
  if (!ok) failed++
}

// --- split CSS template literal from JS body -------------------------------
const cssStart = src.indexOf('const CSS = `')
const cssEnd = cssStart >= 0 ? src.indexOf('`', cssStart + 'const CSS = `'.length) : -1
check('CSS template literal found', cssStart >= 0 && cssEnd > cssStart)
const css = cssStart >= 0 && cssEnd > cssStart ? src.slice(cssStart + 'const CSS = `'.length, cssEnd) : ''
const jsNoCss = src.slice(0, cssStart) + src.slice(cssEnd + 1)

// --- 1. openTab only in the conversation-header OpenButton path ------------
const openTabMatches = [...src.matchAll(/sidebarRight\.openTab/g)]
check('sidebarRight.openTab appears exactly once', openTabMatches.length === 1, 'count=' + openTabMatches.length)
if (openTabMatches.length === 1) {
  const idx = openTabMatches[0].index
  const before = src.slice(0, idx)
  const fnIdx = before.lastIndexOf('function OpenButton')
  const applyIdx = before.lastIndexOf('apply: function (ctx)')
  check('openTab call sits inside the header-action inject (OpenButton opener)',
    fnIdx >= 0 && applyIdx > fnIdx && idx - applyIdx < src.length * 0.12)
  const employeeStart = src.indexOf('function EmployeeCenterPage')
  const employeeEnd = src.indexOf('function OpenButton')
  check('employee center page code has no openTab call', employeeStart >= 0 && !src.slice(employeeStart, employeeEnd).includes('openTab'))
}

// --- 2. no external assets / QQ branding ----------------------------------
// v5 narrows "no external URLs" to exactly ONE user-click-only public page: the Gemini App web entry.
const externalUrls = [...src.matchAll(/https?:\/\/[^\s'"`)]+/gi)].map(m => m[0])
check('no external URLs except the single user-click Gemini App page constant', externalUrls.length === 1 && externalUrls[0] === 'https://gemini.google.com/app' && src.indexOf("const GEMINI_APP_URL = 'https://gemini.google.com/app'") >= 0, externalUrls.join(','))
check('no QQ brand assets or links', !/qq\.com|qpic\.cn|qqlogo|qq-logo|QQ品牌|qzone/i.test(src))
check('avatars only come from the Host avatar route',
  (src.match(/\/agy-panel\/avatar\/[a-z]+\.png/g) || []).length === 4
  && /\/agy-panel\/avatar\/intranet\.png/.test(src)
  && /\/agy-panel\/avatar\/codex\.png/.test(src)
  && src.indexOf("avatar: '/agy-panel/avatar/codex.png'") >= 0
  && !/avatars?\.(?:png|jpg|jpeg|webp|gif)/i.test(src.replace(/\/agy-panel\/avatar\/(?:deepseek|gemini|intranet|codex)\.png/g, '')))
check('only react is required', [...src.matchAll(/require\('([^']+)'\)/g)].every(m => m[1] === 'react'))

// --- 3. CSS: new classes use .ec- prefix, right-pane keeps .agy- ------------
const ecClassCount = (css.match(/\.ec-[a-z0-9-]+/g) || []).length
const agyClassCount = (css.match(/\.agy-[a-z0-9-]+/g) || []).length
check('new UI CSS uses .ec-* classes', ecClassCount > 80, 'ec selectors=' + ecClassCount)
check('right-pane CSS kept as .agy-*', agyClassCount > 40, 'agy selectors=' + agyClassCount)
check('container query root declared', /container-type:\s*inline-size/.test(css) && /@container ec \(max-width: 879px\)/.test(css) && /@container ec \(max-width: 599px\)/.test(css))
const bracesOpen = (css.match(/\{/g) || []).length
const bracesClose = (css.match(/\}/g) || []).length
check('CSS braces balanced', bracesOpen === bracesClose, bracesOpen + ' vs ' + bracesClose)

// --- 4. CSS colors: only tokens + the two local accent hex values ----------
const hexes = [...new Set((css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).map(x => x.toLowerCase()))].sort()
check('hardcoded CSS colors limited to the two Gemini accent variables',
  hexes.length === 2 && hexes.includes('#6d4fd6') && hexes.includes('#b39bff'), JSON.stringify(hexes))
check('no rgb()/rgba()/hsl()/named colors in CSS', !/(?:rgba?|hsla?)\s*\(/i.test(css) && !/:\s*(?:white|black|red|blue|green|gray|grey)\b/i.test(css))
// Token names verified against dsh-client-ui-theme/src/styles/design-platform.css.
const knownTokens = new Set(`appearance-selected-border appearance-selected-fill bg-base bg-document-preview bg-document-selection bg-layer-1 bg-layer-2 bg-layer-3 bg-mask-1 bg-mask-2 bg-mask-3 bg-mask-drop bg-mask-photo bg-module-platform bg-multi-select bg-overlay bg-presentation-stage bg-skeleton border-inverted border-inverted2 border-l1 border-l2 border-l2-darkmode-thin border-l3 border-l4 border-selected brand-primary brand-primary-invert brand-text button-contrast-fill button-elevated-fill button-floating-fill button-floating-hover button-ghost-active-border button-ghost-active-fill button-ghost-active-hover button-info-fill button-info-hover button-primary-dimmed button-primary-fill button-primary-hover button-tool-bar-fill button-tool-bar-fill-invisible button-tool-bar-hover card-fill card-fill-hover card-tile-fill chart-messages chart-system chart-tools code-diff-added code-diff-deleted file-diff-added-bg file-diff-added-gutter file-diff-added-marker file-diff-deleted-bg file-diff-deleted-gutter file-diff-deleted-marker hovercard-bg hovercard-label-primary hovercard-label-secondary hovercard-label-tertiary hovercard-state-done hovercard-state-error illustration-background illustration-backing illustration-detail illustration-inset illustration-shadow illustration-surface interactive-bg-active interactive-bg-hover interactive-bg-hover-accent interactive-bg-hover-danger interactive-bg-hover-solid json-tree-hover json-tree-icon json-tree-keyword json-tree-number json-tree-property json-tree-punctuation json-tree-string label-caption label-deep-diving label-deep-diving-shimmer label-dimmed label-document-preview label-on-color label-primary label-primary-bluish label-primary-dimmed label-primary-foreground label-primary-inverted label-secondary label-shimmer label-tertiary link markdown-citation markdown-code-block markdown-code-block-banner markdown-code-segment-selected markdown-code-segment-unselected markdown-inline-code markdown-placeholder markdown-tag menu-group-header-fill menu-icon scrollbar-bg-l1 scrollbar-bg-l2 scrollbar-hover-l1 scrollbar-hover-l2 state-business-primary state-business-tertiary state-done-primary state-error-primary state-error-secondary state-idle-primary state-success-primary state-success-secondary state-success-tertiary state-warn-label state-warn-primary state-warn-secondary state-warn-tertiary switch-thumb toast-action toast-bg toast-label tooltip-bg tooltip-key-bg tooltip-label trajectory-accent turn-trigger-bg turn-trigger-bg-hover`.split(/\s+/))
const usedTokens = [...new Set([...src.matchAll(/--dsw-alias-([a-z0-9-]+)/g)].map(m => m[1]))].sort()
const unknownTokens = usedTokens.filter(x => !knownTokens.has(x))
check('all --dsw-alias-* tokens exist in DSH design-platform.css', unknownTokens.length === 0, unknownTokens.join(', ') || usedTokens.length + ' tokens used')
check('local accent variables are scoped to .ec-root',
  /\.ec-root\{--ec-gemini-accent:#6d4fd6;/.test(css) && /body\[data-ds-dark-theme\] \.ec-root:not\(\.ec-light\),\.ec-root\.ec-dark\{--ec-gemini-accent:#b39bff\}/.test(css))

// --- 5. every ec-* class token referenced in JS exists in CSS --------------
const usedEc = new Set()
for (const m of jsNoCss.matchAll(/['"]([^'"]*)['"]/g)) {
  for (const tok of m[1].match(/\bec-[a-z0-9-]+/g) || []) {
    if (tok === 'ec-gemini-accent' || tok === 'ec-emp-accent') continue
    if (tok.endsWith('-')) continue // dynamic modifier prefix, checked separately below
    usedEc.add(tok)
  }
}
const missingEc = [...usedEc].filter(tok => !new RegExp('\\.' + tok + '(?![a-z0-9-])').test(css))
check('every literal ec-* class used in JS has a CSS rule', missingEc.length === 0, missingEc.join(', ') || usedEc.size + ' classes checked')
// Dynamic modifier prefixes used in concatenations.
for (const prefix of ['ec-pill--', 'ec-statusdot--', 'ec-pill ec-pill--', 'ec-tools-capsule--', 'ec-tool-state', 'ec-sessions--', 'ec-emp--', 'ec-mstrip-item--', 'ec-ds-v--', 'ec-skel--', 'ec-spin--', 'ec-rail--', 'ec-btn--', 'ec-session--', 'ec-ws-topbar--', 'ec-pill--']) {
  // no-op loop kept for readability; concrete variants are asserted below
}
for (const v of ['ec-pill--running', 'ec-pill--failed', 'ec-pill--idle', 'ec-pill--warn', 'ec-statusdot--busy', 'ec-statusdot--warn', 'ec-statusdot--error', 'ec-statusdot--idle', 'ec-tools-capsule--error', 'ec-tool-state--error', 'ec-sessions--full', 'ec-emp--active', 'ec-mstrip-item--active', 'ec-ds-v--mono', 'ec-skel--title', 'ec-skel--bubble', 'ec-skel--line', 'ec-skel--line2', 'ec-skel--line3', 'ec-spin--sm', 'ec-rail--mid', 'ec-btn--primary', 'ec-btn--new', 'ec-session--active', 'ec-inline-sessions']) {
  check('CSS has .' + v, new RegExp('\\.' + v + '(?![a-z0-9-])').test(css))
}

// --- 6. dictionaries: zh keys cover every t('literal') / translate('literal')
const zhStart = src.indexOf('const zhNative = {')
const zhEnd = src.indexOf('const enBase = {')
const zhBlock = src.slice(zhStart, zhEnd)
const dictKeys = new Set([...zhBlock.matchAll(/^\s{6}([A-Za-z][A-Za-z0-9_]*):/gm)].map(m => m[1]))
const usedKeys = new Set()
for (const m of src.matchAll(/\b(?:t|translate)\('([A-Za-z][A-Za-z0-9_]*)'/g)) usedKeys.add(m[1])
for (const k of ['starter1', 'starter2', 'dsIdle', 'dsWorking', 'dsApproval', 'dsAnswer', 'gsIdle', 'gsThinking', 'gsTool', 'gsFailed', 'gsBusy', 'dsState', 'dsCwd', 'dsWorkspace', 'dsModel', 'dsLastActive']) usedKeys.add(k)
const missingKeys = [...usedKeys].filter(k => !dictKeys.has(k)).sort()
check('zh dictionary covers all statically used keys', missingKeys.length === 0, missingKeys.join(', ') || usedKeys.size + ' keys checked')
check('zhNative and enBase blocks found', zhStart >= 0 && zhEnd > zhStart && /const en = Object\.assign\(\{\}, zhNative, enBase\)/.test(src))

// --- 7. required contract markers ------------------------------------------
const required = [
  ['polling constants', /POLL_RUNNING_MS = 1000[\s\S]{0,80}POLL_IDLE_MS = 2500/],
  ['message limit', /MAX_MESSAGE_CHARS = 30000/],
  ['localStorage keys', /ec\.panel\.collapsed/],
  ['last-session/model keys', /dsh-employee-center\.v1\.lastSession/],
  ['model key', /dsh-employee-center\.v1\.model/],
  ['IME guard', /native\.isComposing \|\| e\.keyCode === 229 \|\| composingRef\.current/],
  ['composition handlers', /onCompositionStart[\s\S]{0,200}onCompositionEnd/],
  ['AbortController', /new AbortController\(\)/],
  ['visibilitychange', /addEventListener\('visibilitychange'/],
  ['near-bottom threshold', /dist < 48/],
  ['single snapshot endpoint', /\/agy-panel\/api\/snapshot/],
  ['send endpoint', /\/agy-panel\/api\/gemini\/send/],
  ['cancel endpoint', /\/agy-panel\/api\/gemini\/cancel/],
  ['new endpoint', /\/agy-panel\/api\/gemini\/new/],
  ['sidebar.panellist registration', /name: 'sidebar\.panellist',\s*id: 'employees',\s*order: 20/],
  ['main keyed registration', /name: 'main',\s*key: 'employees'/],
  ['right tab kept', /name: 'sidebar\.right\.pane\.tab',\s*key: ID/],
  ['tab kind kept', /sidebarRightTabs\.register\(\{[\s\S]{0,120}id: ID,\s*kind: KIND/],
  ['legacy snapshot fallback', /legacy: true/],
  ['ProcessDrawer', /function ProcessDrawer/],
  ['useSessionSnapshot hook', /function useSessionSnapshot/],
  ['openSession/startSession used', /ws\.openSession\(sessionId\)/],
  ['startSession fallback', /startSession\(\)/],
  ['friendly over-limit', /消息过长（超过 30000 字符）/],
  ['busy banner', /busyOther: 'Gemini 正在回复「\{title\}」'/],
]
for (const [name, re] of required) check('marker: ' + name, re.test(src))

// --- 8. v2: workspace tree / unified shell / handoff / boundaries ----------
check('v2 localStorage keys: own view prefs + last employee',
  /LS_SESSIONS_VIEW = 'ec\.sessions\.view\.v1'/.test(src) && /LS_LAST_EMPLOYEE = 'ec\.last\.employee\.v1'/.test(src))
check('native workspace view key is read-only (never written)',
  /LS_NATIVE_WORKSPACE_VIEW = 'dsh\.workspace\.view\.v5'/.test(src)
  && /readLocal\(LS_NATIVE_WORKSPACE_VIEW\)/.test(src)
  && !/write(Local)?\([^\n]*LS_NATIVE_WORKSPACE_VIEW/.test(src)
  && !/setItem\(\s*['"]dsh\.workspace\.view\.v5/.test(src)
  && (src.match(/LS_NATIVE_WORKSPACE_VIEW/g) || []).length === 2)
check('three session view modes + tree default', /VIEW_MODES = \['workspace-tree', 'workspace', 'flat'\]/.test(src) && /DEFAULT_VIEW_MODE = 'workspace-tree'/.test(src))
check('native stored groupBy parsed then own key wins',
  /function parseStoredGroupBy\(raw\)/.test(src) && /function readInitialSessionView\(\)/.test(src)
  && /if \(!groupBy\) groupBy = parseStoredGroupBy\(readLocal\(LS_NATIVE_WORKSPACE_VIEW\)\)/.test(src)
  && /if \(!groupBy\) groupBy = DEFAULT_VIEW_MODE/.test(src))
check('own view prefs persist groupBy + collapsed as JSON',
  /writeLocal\(LS_SESSIONS_VIEW, JSON\.stringify\(\{ groupBy: groupBy, collapsed: collapsed \}\)\)/.test(src))
check('workspace tree pure helpers exported by name',
  /function folderPathOf\(path\)/.test(src) && /function owningParentFolderOf\(path, parents\)/.test(src)
  && /function buildWorkspaceTree\(mode, workspaces, rows, pinnedIds, collapsed, t, extraRows\)/.test(src)
  && /owningParentFolderOf\(item\.path, allPaths\)/.test(src))
check('folderPath matches native rule (windows drive/UNC, POSIX literal backslash)',
  /const windows = \/\^\[A-Za-z\]:\[\/\\\\\]\/\.test\(p\) \|\| p\.indexOf\('\\\\\\\\'\) === 0/.test(src)
  && /windows \? p\.replace\(\/\\\\\/g, '\/'\) : p/.test(src))
check('workspace-tree only attaches children in tree mode', /if \(viewMode === 'workspace-tree'\) \{[\s\S]{0,500}parentNode\.children\.push\(node\)/.test(src))
check('session filtering helper hides subagent/side/archived/blank with blank exception',
  /function filterVisibleSessions\(sessionsState, workspaces, keepIds\)/.test(src)
  && /s\.origin === 'subagent' \|\| s\.origin === 'side'/.test(src)
  && /if \(s\.blank && !keep\.has\(s\.id\)\) continue/.test(src)
  && /if \(archived\.has\(s\.id\)\) continue/.test(src))
check('rows sorted pinned first then updatedAt (no bound-first promotion)',
  /function sortSessionRows\(rows, pinnedIds\)/.test(src)
  && /pinnedSessionIds/.test(src)
  && !/a\.bound !== b\.bound/.test(src))
check('row summary per employee + bind mark at end of row',
  /showBind: employee === 'gemini' && bound/.test(src)
  && /row\.summary/.test(src) && /row\.showBind \? h\('span', \{ className: 'ec-session-bound'/.test(src))
check('row running uses activeTurn + bindings summary running/active_turn_id',
  /activeSessionId === s\.id\) \|\| !!\(kb && \(kb\.running \|\| kb\.activeTurnId\)\)/.test(src))
check('bindings summary endpoint polled ~5s', /BINDINGS_SUMMARY_URL = '\/agy-panel\/api\/bindings_summary'/.test(src) && /SUMMARY_POLL_MS = 5000/.test(src) && /function useBindingsSummary\(active, refreshKey\)/.test(src))
check('bindings summary overall refresh replaces map (drops absent)',
  /function applyBindingsSummary\(json\)/.test(src) && /knownBindings\.clear\(\)/.test(src) && /next\.forEach\(function \(value, key\) \{ knownBindings\.set\(key, value\) \}\)/.test(src))
check('summary refreshed after Gemini send/cancel/new success', (src.match(/refreshSummary\(\)/g) || []).length >= 3)
const summaryFn = src.slice(src.indexOf('function useBindingsSummary'), src.indexOf('function snapshotUrl'))
check('summary visibility pause/resume', summaryFn.includes("const onVisibility = function () {") && summaryFn.includes("if (isHidden()) { clearTimer(); return }") && summaryFn.includes("tick()"))
check('unified WorkspaceShell + WorkspaceTopBar shared by both employees',
  /function WorkspaceShell\(props\)/.test(src) && /function WorkspaceTopBar\(props\)/.test(src)
  && /h\(WorkspaceTopBar, \{\s*t: t, employee: 'gemini'/.test(src)
  && /h\(WorkspaceTopBar, \{\s*t: t, employee: 'deepseek'/.test(src)
  && /h\(WorkspaceShell, \{\s*t: t,\s*className: 'ec-gem'/.test(src)
  && /h\(WorkspaceShell, \{ t: t, className: 'ec-dsv2'/.test(src))
check('DeepSeek native host kept (probe) + old workbench card fallback',
  /name: 'employeeCenter\.deepseek\.host'/.test(src) && /name: 'employeeCenter\.deepseek\.conversation'/.test(src)
  && /function DeepSeekNativeHost/.test(src) && /function DeepSeekNativeConversation/.test(src)
  && /fallbackCard/.test(src) && /function DeepSeekWorkspace\(props\)/.test(src)
  && /renderFactorySlot\('employeeCenter\.deepseek\.host'/.test(src))
check('handoff Gemini reply -> DeepSeek: header text + fill retry loop in apply',
  /HANDOFF_GEMINI_HEADER = '来自 Gemini 的回复（请核对后发送）：'/.test(src)
  && /function handoffTextFromGemini\(reply\)/.test(src)
  && /const fillDeepSeekDraft = function \(sessionId, text, signal\)/.test(src)
  && /FILL_DRAFT_RETRY_MS = 220/.test(src) && /FILL_DRAFT_TIMEOUT_MS = 5000/.test(src)
  && /svc\.scope\(sessionId\)/.test(src) && /scope\.get\('conversation'\)/.test(src)
  && /input\.setDraft\(text\)/.test(src) && /input\.focus/.test(src)
  && /fillDeepSeekDraft: fillDeepSeekDraft/.test(src)
  && /onHandoffToDeepSeek: transferToDeepSeek/.test(src))
check('handoff failure -> clipboard copy + Chinese notice',
  /handoffFilled: '已填入 DeepSeek 草稿（未发送）'/.test(src)
  && /handoffCopied: '无法直接填入草稿，已复制到剪贴板，请在输入框粘贴'/.test(src)
  && /navigator\.clipboard\.writeText\(payload\)/.test(src))
check('handoff DeepSeek -> Gemini: clipboard read, switch, draft merge, no auto send',
  /navigator\.clipboard\.readText\(\)/.test(src)
  && /function mergeDraftText\(existing, incoming\)/.test(src)
  && /toGeminiSwitchedNoClipboard: '已切到 Gemini；剪贴板为空或未读到内容，请手动粘贴'/.test(src)
  && /const transferToGemini = function \(\)/.test(src)
  && /onToGemini: transferToGemini/.test(src))
const handoffDraftJs = src.slice(src.indexOf('function fillDeepSeekDraftWith('), src.indexOf('function remotePollDelay('))
check('handoff never calls send/Enter automatically', !/dispatchEvent\([^\n]*KeyboardEvent/.test(src) && !/requestSubmit/.test(src) && handoffDraftJs.indexOf('.submit(') === -1)
check('default employee deepseek with ec.last.employee.v1 persistence',
  /function readStoredEmployee\(\)/.test(src) && /return v === 'gemini' \|\| v === 'deepseek' \|\| v === 'intranet' \|\| v === 'codex' \? v : 'deepseek'/.test(src)
  && /useState\(readStoredEmployee\)/.test(src) && /setEmployee\(emp\)\s*\n\s*writeLocal\(LS_LAST_EMPLOYEE, emp\)/.test(src)
  && /roomModeFromState\(groupMode, effectiveEmployee\)/.test(src))
check('Gemini new-chat disabled while busyOther', /newDisabled: runningHere \|\| newingHere \|\| sendingHere \|\| stoppingHere \|\| busyOther/.test(src))
check('ProcessDrawer summary uses 共 N 轮; en has matching key',
  /t\('turnCountTotal', \{ n: turns\.length \}\)/.test(src) && /turnCountTotal: '共 \{n\} 轮'/.test(src) && /turnCountTotal: 'Total: \{n\} turn\(s\)'/.test(src))
check('awaiting clears on turn count / turn id / running (no 2s window)',
  /const beforeLastTurnId = turns\.length/.test(src) && /beforeLastTurnId: beforeLastTurnId/.test(src)
  && /const lastChanged = !!lastId && lastId !== \(awaiting\.beforeLastTurnId \|\| ''\)/.test(src)
  && !/started >= awaiting\.sentAt - 2000/.test(src))
check('SessionsPane consumes onCollapse in all passing usages',
  /if \(props\.onCollapse\) \{[\s\S]{0,400}onClick: props\.onCollapse/.test(src)
  && (src.match(/onCollapse:/g) || []).length >= 2)
check('EcErrorBoundary covers page, right pane, sessions, workspaces, drawer, native host',
  (src.match(/h\(EcErrorBoundary/g) || []).length >= 7
  && /function EmployeeCenterRoot\(props\)/.test(src)
  && /}, EmployeeCenterRoot\)/.test(src)
  && /componentDidUpdate\(prevProps\)/.test(src) && /this\.retry = this\.retry\.bind\(this\)/.test(src)
  && /renderFallback\(this\.state\.error, this\.retry\)/.test(src))
check('openNativeDetail label used for unified native action', /openNativeDetail: '原生详情 \/ 轨迹 ↗'/.test(src) && (src.match(/t\('openNativeDetail'\)/g) || []).length >= 2)
check('workspace tree view switch in SessionsPane head with three labels',
  /className: 'ec-view-switch'/.test(src) && /VIEW_MODES\.map/.test(src) && /viewTree: '目录树'/.test(src) && /viewWorkspace: '工作区'/.test(src) && /viewFlat: '平铺'/.test(src))
check('running employees summary/status field consumed', /activeTurnId: typeof b\.active_turn_id === 'string' \? b\.active_turn_id : null/.test(src) && /running: b\.running === true/.test(src) && /excerpt: typeof b\.excerpt === 'string' \? b\.excerpt : ''/.test(src))

// --- 8b. v2 independent-review fix round (task-6) ---------------------------
check('fix1 row spinner uses employeeRunning, not Gemini-perspective running',
  /row\.employeeRunning \? h\(Spinner, \{ small: true \}\) : null/.test(src) && !/row\.running \? h\(Spinner, \{ small: true \}\) : null/.test(src))
check('fix1 DeepSeek employeeRunning = running OR pending interaction; Gemini = Gemini runs',
  /const employeeRunning = employee === 'deepseek' \? !!\(st && \(st\.running \|\| pendingKindOf\(st\)\)\)\s*\n\s*: \(employee === 'intranet' \? remoteBusy : running\)/.test(src)
  && /const running = \(!!activeSessionId && activeSessionId === s\.id\) \|\| !!\(kb && \(kb\.running \|\| kb\.activeTurnId\)\)/.test(src))
check('fix2 native host boundary has no remount key; uses resetKey only',
  !/key: 'native-'/.test(src)
  && /h\(EcErrorBoundary, \{ resetKey: selected\.id, renderFallback: fallbackCard \},/.test(src))
check('fix2 EcErrorBoundary clears error when resetKey changes without remount',
  /componentDidUpdate\(prevProps\) \{[\s\S]{0,200}this\.state\.error && prevProps && prevProps\.resetKey !== this\.props\.resetKey[\s\S]{0,120}this\.setState\(\{ error: null \}\)/.test(src))
check('fix2 chooseWorkspace retains next once, adopts, releases old, updates held',
  /nextRef = props\.retain\(nextId\)/.test(src) && /heldRef\.current = nextRef/.test(src)
  && /oldRef\.release\(\)/.test(src) && /if \(oldRef && oldRef\.sessionId !== nextId/.test(src))
check('fix2 host effect reuses heldRef when sessionId matches (no double retain)',
  /if \(!reference \|\| reference\.sessionId !== sessionId\) \{/.test(src)
  && /const ref = heldRef\.current[\s\S]{0,140}if \(ref && ref\.sessionId === sessionId\)/.test(src))
check('fix3a DeepSeek->Gemini button names clipboard read explicitly',
  /toGemini: '带剪贴板内容到 Gemini'/.test(src)
  && /toGeminiHint: '切到 Gemini，并把剪贴板文本填入该会话草稿（仅点击时读取剪贴板）'/.test(src)
  && /toGeminiSwitchedNoClipboard: '已切到 Gemini；剪贴板为空或未读到内容，请手动粘贴'/.test(src)
  && /toGemini: 'Bring clipboard to Gemini'/.test(src))
check('fix3a whitespace-only clipboard counts as unread; non-blank merges raw text',
  /function nonBlankClipboardText\(value\)/.test(src)
  && /const copied = nonBlankClipboardText\(text\)/.test(src)
  && /if \(copied\) \{/.test(src))
check('fix3a clipboard readText only inside explicit transfer click handler',
  /const transferToGemini = function \(\) \{[\s\S]{0,1400}navigator\.clipboard\.readText\(\)/.test(src)
  && (src.match(/navigator\.clipboard\.readText\(/g) || []).length === 1)
check('fix3b fillDeepSeekDraftWith supports signal/cancel statuses + merge existing draft',
  /function fillDeepSeekDraftWith\(resolveSessions, sessionId, text, signal, timing\)/.test(src)
  && /const isAborted = function \(\) \{ return !!\(signal && signal\.aborted\) \}/.test(src)
  && /status: 'aborted'/.test(src) && /status: 'timeout'/.test(src) && /status: 'filled'/.test(src) && /status: 'merged'/.test(src)
  && /function readNativeDraft\(input\)/.test(src) && /input\.state/.test(src) && /getSnapshot/.test(src) && /snap\.draft/.test(src)
  && /existing\.indexOf\(text\) !== -1/.test(src) && /existing\.replace\(\/\\s\+\$\/, ''\) \+ '\\n\\n' \+ text/.test(src)
  && /const existing = readNativeDraft\(input\)/.test(src))
check('fix3b abort checks before/after retry wait and before setDraft',
  /if \(isAborted\(\)\) \{ finish\(\{ status: 'aborted' \}\); return \}/.test(src)
  && /await wait\(retryMs\)[\s\S]{0,120}if \(isAborted\(\)\) \{ finish\(\{ status: 'aborted' \}\); return \}/.test(src)
  && /if \(input && typeof input\.setDraft === 'function'\) \{[\s\S]{0,120}if \(isAborted\(\)\) \{ finish\(\{ status: 'aborted' \}\); return \}/.test(src))
check('fix3b page owns AbortController per handoff and aborts on leave/change/unmount/new',
  /const handoffAbortRef = useRef\(null\)/.test(src) && /const abortHandoff = function \(\) \{/.test(src)
  && /token\.controller\.abort\(\)/.test(src)
  && /const controller = typeof AbortController !== 'undefined' \? new AbortController\(\) : null/.test(src)
  && /if \(emp !== 'deepseek'\) abortHandoff\(\)/.test(src)
  && /if \(id !== selectedId\) abortHandoff\(\)/.test(src)
  && /useEffect\(function \(\) \{\s*abortHandoff\(\)\s*\}, \[selectedId\]\)/.test(src)
  && /useEffect\(function \(\) \{\s*return function \(\) \{ abortHandoff\(\) \}\s*\}, \[\]\)/.test(src))
check('fix3b transfer starts by aborting previous; all notices gated on still current/same target',
  /const payload = handoffTextFromGemini\(replyText\)[\s\S]{0,180}abortHandoff\(\)/.test(src)
  && /const isCurrent = function \(\) \{[\s\S]{0,180}handoffAbortRef\.current === token/.test(src)
  && /const stillSameTarget = function \(\) \{[\s\S]{0,140}employeeRef\.current === 'deepseek' && selectedIdRef\.current === sid/.test(src)
  && /if \(!isCurrent\(\)\) return/.test(src) && /if \(!stillSameTarget\(\)\) \{ release\(\); return \}/.test(src))
check('fix3b only filled/merged succeed; only timeout falls back to clipboard',
  /result\.status === 'filled' \|\| result\.status === 'merged'/.test(src)
  && /if \(!result \|\| result\.status !== 'timeout'\) \{ release\(\); return \}/.test(src)
  && /handoffMerged: '已追加到 DeepSeek 草稿（未发送）'/.test(src)
  && /handoffAlready: 'DeepSeek 草稿已包含这段内容（未重复写入，未发送）'/.test(src)
  && /result\.unchanged \? 'handoffAlready' : 'handoffMerged'/.test(src))
check('fix4 auto-expand marks handled only after direct workspace/branch found',
  /const branchIds = workspaceBranchIdsForSession\(selectedId, workspaces\)[\s\S]{0,140}if \(!branchIds \|\| !branchIds\.length\) return[\s\S]{0,80}lastAutoExpandRef\.current = selectedId/.test(src)
  && /function workspaceBranchIdsForSession\(selectedId, workspaces\)/.test(src)
  && /const branchIds = workspaceBranchIdsForSession\(selectedId, workspaces\)/.test(src)
  && /\}, \[selectedId, workspaces\]\)/.test(src)
  && !/lastAutoExpandRef\.current = selectedId\s*\n\s*const items/.test(src))
check('fix5 excerpt unified at 80 chars for snapshot + summary',
  /function excerptOf\(value\)[\s\S]{0,260}\.slice\(0, 80\)/.test(src)
  && /excerpt: excerptOf\(src\.excerpt\)/.test(src) && /excerpt = excerptOf\(src\)/.test(src)
  && !/clipText\(src, 40\)/.test(src) && !/function clipText\(/.test(src))
check('fix5 summary freshness clock: 15s, set on success, cleared on failure/invalid',
  /SUMMARY_FRESH_MS = 15000/.test(src) && /let summaryActiveAt = 0/.test(src)
  && /function bindingSummaryIsFresh\(now\)[\s\S]{0,200}summaryActiveAt > 0 && \(at - summaryActiveAt\) < SUMMARY_FRESH_MS/.test(src)
  && /summaryActiveAt = Date\.now\(\)/.test(src)
  && /function resetBindingSummaryClock\(\) \{[\s\S]{0,60}summaryActiveAt = 0/.test(src)
  && /if \(!applied\) resetBindingSummaryClock\(\)/.test(src) && /else resetBindingSummaryClock\(\)/.test(src)
  && /if \(e && e\.name === 'AbortError'\) return\s*resetBindingSummaryClock\(\)/.test(src))
check('fix5 snapshot rememberBinding does not override fresh summary',
  /function rememberBinding\(sessionId, info\) \{[\s\S]{0,260}if \(bindingSummaryIsFresh\(\)\) return/.test(src))
check('fix5 unbound sessions are never inserted; known bound mark is dropped on reset',
  /if \(!next\.bound\) \{[\s\S]{0,220}if \(prev\) \{[\s\S]{0,120}knownBindings\.delete\(sessionId\)[\s\S]{0,80}notifyKnownBindings\(\)[\s\S]{0,80}return/.test(src)
  && /const prev = knownBindings\.get\(sessionId\)[\s\S]{0,400}if \(!next\.bound\)/.test(src))
check('fix5 applyBindingsSummary compares before notifying; unchanged summary does not redraw',
  /let changed = next\.size !== knownBindings\.size/.test(src)
  && /if \(changed\) \{[\s\S]{0,220}notifyKnownBindings\(\)/.test(src))
check('fix5 dead summaryActiveSessionId removed', !/summaryActiveSessionId/.test(src))
check('fix6 mid dropdown collapse only closes drawer; wide manual collapse still persists',
  /onCollapse: function \(\) \{ setDrawerOpen\(false\) \},/.test(src)
  && !/setDrawerOpen\(false\); updateCollapsed\(true\)/.test(src)
  && /onCollapse: function \(\) \{ updateCollapsed\(true\) \}/.test(src)
  && /writeLocal\(LS_COLLAPSED, v \? '1' : '0'\)/.test(src))
for (const v of ['ec-view-btn--active', 'ec-ws-group--nested', 'ec-ws-group--ungrouped', 'ec-ws-toggle--static', 'ec-handoff-btn', 'ec-handoff-note', 'ec-workspace-shell', 'ec-ws-shell-body', 'ec-ws-rows', 'ec-error-fallback', 'ec-page-fallback', 'ec-folder-icon', 'ec-chat-cwd', 'ec-ds-workspace-empty', 'ec-ws-fallback', 'ec-shell-bar']) {
  check('CSS has .' + v, new RegExp('\\.' + v + '(?![a-z0-9-])').test(css))
}

// --- 8b. v2.1 出差 DS (remote DSH) -----------------------------------------
const employeesStart = src.indexOf('const EMPLOYEES = [')
const employeesBlock = src.slice(employeesStart, src.indexOf('const STARTERS'))
check('v21 EMPLOYEES third employee intranet (出差 DS) after gemini/deepseek',
  /id: 'gemini'[\s\S]{0,260}id: 'deepseek'[\s\S]{0,380}id: 'intranet'/.test(employeesBlock)
  && /name: '出差 DS'/.test(employeesBlock) && /initial: '内'/.test(employeesBlock)
  && /avatar: '\/agy-panel\/avatar\/intranet\.png'/.test(employeesBlock)
  && /accent: 'var\(--dsw-alias-brand-primary\)'/.test(employeesBlock) && /badge: 'globe'/.test(employeesBlock))
check('v21 readStoredEmployee allows intranet, keeps old values and deepseek default',
  /function readStoredEmployee\(\)[\s\S]{0,240}return v === 'gemini' \|\| v === 'deepseek' \|\| v === 'intranet' \|\| v === 'codex' \? v : 'deepseek'/.test(src))
check('v21 Avatar globe badge is inline SVG at bottom-left with dynamic sizes',
  /emp\.badge === 'globe'[\s\S]{0,760}h\('svg'[\s\S]{0,420}h\('circle'/.test(src)
  && /\.ec-avatar-badge\{position:absolute;left:-4px;bottom:-4px/.test(css) && /badgePx = Math\.max\(12, Math\.round\(size \* 0\.4\)\)/.test(src))
check('v21 StatusDot supports ok/offline/busy/spinning (existing idle stays green)',
  /const cls = \(level === 'busy' \|\| props\.spinning === true\) \? 'busy'[\s\S]{0,260}level === 'ok' \? 'ok'[\s\S]{0,160}level === 'offline' \? 'offline' : 'idle'/.test(src)
  && /\.ec-statusdot--ok\{background:var\(--dsw-alias-state-success-primary\)\}/.test(css)
  && /\.ec-statusdot--offline\{background:var\(--dsw-alias-state-idle-primary\)\}/.test(css)
  && /dark-theme\] \.ec-root:not\(\.ec-light\),\.ec-root\.ec-dark\{--ec-gemini-accent:#b39bff\}/.test(css)
  && /\.ec-statusdot--busy\{background:transparent;border-color:var\(--dsw-alias-bg-layer-1\);border-right-color:var\(--ec-emp-accent\)/.test(css)
  && !/--dsw-alias-state-warning-primary/.test(src))
check('v21 health probe: mount-only GET /dsh-relay/api/health, only HTTP 200 + ok:true reveals third employee',
  /function useRemoteHealth\(\)[\s\S]{0,900}fetch\(REMOTE_HEALTH_URL, init\)[\s\S]{0,420}if \(!res \|\| res\.status !== 200\) throw[\s\S]{0,380}json\.ok === true[\s\S]{0,220}configured: json\.configured !== false[\s\S]{0,320}available: false/.test(src)
  && /const REMOTE_HEALTH_URL = '\/dsh-relay\/api\/health'/.test(src)
  && !/setInterval/.test(src.slice(src.indexOf('function useRemoteHealth()'), src.indexOf('function useRemoteSnapshot('))))
check('v21 stored intranet falls back to deepseek only after health checked & unavailable; intranet switch requires health available',
  /if \(employee === 'intranet' && healthChecked && !healthAvailable\) \{[\s\S]{0,240}setEmployee\('deepseek'\)[\s\S]{0,160}writeLocal\(LS_LAST_EMPLOYEE, 'deepseek'\)/.test(src)
  && /if \(id === 'intranet' && !healthAvailable\) return/.test(src)
  && /const effectiveEmployee = \(employee === 'intranet' && !healthAvailable\) \? 'deepseek' : employee/.test(src))
check('v21 third employee visibility is health-filtered for the v8 room mode bar',
  /const visibleEmployees = EMPLOYEES\.filter\(function \(emp\) \{ return emp\.id !== 'intranet' \|\| healthAvailable \}\)/ .test(src)
  && /if \(props\.healthAvailable\) ids\.push\('intranet'\)/.test(src)
  && /healthAvailable: healthAvailable,/.test(src))
check('v21 remote status dot priority: unconfigured/offline/unchecked gray; pending amber > active busy > failed red > online green',
  /function aggregateRemote\(health, snapshot\) \{/.test(src)
  && /if \(!health \|\| health\.available !== true\) return \{ level: 'offline', key: 'remoteStatusUnchecked' \}/.test(src)
  && /if \(health\.configured === false\) return \{ level: 'offline', key: 'remoteStatusUnconfigured' \}/.test(src)
  && /if \(pending\.length > 0\) return \{ level: 'warn', key: 'remoteStatusPending' \}/.test(src)
  && /if \(active\) return \{ level: 'busy', key: 'remoteStatusActive' \}/.test(src)
  && /if \(last && REMOTE_FAILED_STATES\.indexOf\(last\.state\) !== -1\) return \{ level: 'error', key: 'remoteStatusFailed' \}/.test(src)
  && /if \(conn === 'online'\) return \{ level: 'ok', key: 'remoteStatusOnline' \}/.test(src)
  && /if \(conn === 'offline'\) return \{ level: 'offline', key: 'remoteStatusOffline' \}/.test(src))
check('v21 polling constants 2000/4500/8000 and pure delay decision',
  /REMOTE_POLL_ACTIVE_MS = 2000/.test(src) && /REMOTE_POLL_IDLE_MS = 4500/.test(src) && /REMOTE_POLL_BACKGROUND_MS = 8000/.test(src)
  && /function remotePollDelay\(employee, activeCount, available\) \{[\s\S]{0,360}if \(employee === 'intranet'\) return active \? REMOTE_POLL_ACTIVE_MS : REMOTE_POLL_IDLE_MS[\s\S]{0,120}return active \? REMOTE_POLL_BACKGROUND_MS : null/.test(src))
check('v21 useRemoteSnapshot visibility/abort/immediate semantics',
  /function useRemoteSnapshot\(sessionId, employee, available, onSnapshot, onUnavailable\) \{/.test(src)
  && /const isHidden = function \(\) \{ return typeof document !== 'undefined' && document\.visibilityState === 'hidden' \}/.test(src)
  && /const delay = remotePollDelay\(employee, lastActiveCount\(\), avail\)/.test(src)
  && /timer = setTimeout\(tick, delay\)/.test(src)
  && /if \(isHidden\(\)\) \{[\s\S]{0,220}controller\.abort\(\)/.test(src)
  && /if \(employee === 'intranet' \|\| lastActiveCount\(\) > 0\) tick\(\)/.test(src)
  && /const immediate = nonceChanged \|\| employee === 'intranet'/.test(src)
  && /if \(immediate\) tick\(\)\s*else schedule\(\)/.test(src)
  && !/setInterval/.test(src.slice(src.indexOf('function useRemoteSnapshot('), src.indexOf('function snapshotUrl(')))
  && /REMOTE_SNAPSHOT_URL \+ \(currentSid \? '\?dsh_session_id=' \+ encodeURIComponent\(currentSid\) : ''\)/.test(src)
  && /e\.status === 404[\s\S]{0,260}onUnavailable/.test(src))
check('v21 useRemoteSnapshot request is GET same-origin/no-store/accept and keeps old data on errors',
  /const init = \{ credentials: 'same-origin', cache: 'no-store', headers: \{ accept: 'application\/json' \} \}/.test(src)
  && /setSt\(function \(prev\) \{\s*return \{ key: currentSid, data: prev\.key === currentSid \? prev\.data : null, error: msg, loading: false \}/.test(src))
check('v21 returning visible resets summary clock then immediately ticks',
  /function useBindingsSummary\(active, refreshKey\)[\s\S]{0,2300}resetBindingSummaryClock\(\)\s*tick\(\)/.test(src)
  && /\/\/ Coming back to the page: drop the old summary freshness/.test(src))
check('v21 only same-origin /dsh-relay/api/* (health/snapshot/send/new/refresh) — no public URLs',
  [src.match(/const REMOTE_HEALTH_URL = '([^']+)'/)[1], src.match(/const REMOTE_SNAPSHOT_URL = '([^']+)'/)[1], src.match(/const REMOTE_SEND_URL = '([^']+)'/)[1], src.match(/const REMOTE_NEW_URL = '([^']+)'/)[1], src.match(/const REMOTE_REFRESH_URL = '([^']+)'/)[1]].join(',') === '/dsh-relay/api/health,/dsh-relay/api/snapshot,/dsh-relay/api/send,/dsh-relay/api/new,/dsh-relay/api/refresh'
  && !/https?:\/\//.test(src.slice(src.indexOf('const REMOTE_HEALTH_URL'), src.indexOf('const STARTERS')).replace("const GEMINI_APP_URL = 'https://gemini.google.com/app'", '')))
check('v21 postJsonRemote POST headers: content-type JSON + x-dsh-employee-center:1, same-origin/no-store, JSON body',
  /function postJsonRemote\(url, body\) \{[\s\S]{0,720}method: 'POST'[\s\S]{0,220}credentials: 'same-origin'[\s\S]{0,100}cache: 'no-store'[\s\S]{0,200}headers: \{ 'content-type': 'application\/json', accept: 'application\/json', 'x-dsh-employee-center': '1' \}[\s\S]{0,100}body: JSON\.stringify\(body \|\| \{\}\)/.test(src))
check('v21 postJsonRemote error extraction json.message > json.error > controlled localized fallback',
  /if \(typeof json\.message === 'string' && json\.message\) message = json\.message\s*else if \(typeof json\.error === 'string' && json\.error\) message = json\.error/.test(src)
  && /function remoteErrorText\(t, err, fallbackKey\) \{[\s\S]{0,180}err\.serverMessage[\s\S]{0,120}return t\(fallbackKey\)/.test(src)
  && /setRemoteComposerError\(\{ sessionId: sid, text: remoteErrorFor\(err, 'remoteSendFailed'\) \}\)/.test(src))
check('v21 send: approval local/intranet ternary, exact text, dsh_session_id body via postJsonRemote',
  /const approval = remoteApprovalIntranet \? 'intranet' : 'local'/.test(src)
  && /postJsonRemote\(REMOTE_SEND_URL, \{ dsh_session_id: sid, text: text, approval: approval \}\)/.test(src)
  && /const \[remoteApprovalIntranet, setRemoteApprovalIntranet\] = useState\(false\)/.test(src))
check('v21 send: running remote tasks do not block sending; only sending same S is guarded',
  (function () { const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('const newRemote = function () {')); return /if \(!sid \|\| remoteSendingFor === sid\) return/.test(b) && !/busyOther|runningHere|anyKnownRunning|stoppingHere/.test(b) })( ))
check('v21 send success clears only unchanged draft, warning notice, clears that S optimistic marker, reloads snapshot',
  /if \(\(remoteDraftsRef\.current\.get\(sid\) \|\| ''\) === text\) \{[\s\S]{0,150}remoteDraftsRef\.current\.delete\(sid\)/.test(src)
  && /if \(typeof json\.warning === 'string' && json\.warning\) \{[\s\S]{0,160}setRemoteNotice\(\{ text: json\.warning\.slice\(0, 300\)/.test(src)
  && /setRemoteNewOptimistic\(function \(prev\) \{[\s\S]{0,220}delete next\[sid\][\s\S]{0,80}return next/.test(src)
  && /remoteHook\.reload\(\)/.test(src))
check('v21 send failure keeps draft/marker, shows controlled composer error, writes no code',
  (function () {
    const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('const newRemote = function () {'))
    const c = b.slice(b.indexOf('}).catch(function (err) {'))
    return /setRemoteComposerError\(\{ sessionId: sid, text: remoteErrorFor\(err, 'remoteSendFailed'\) \}\)/.test(c)
      && !/remoteDraftsRef\.current\.delete|setRemoteNewOptimistic|remoteCodesRef/.test(c)
  })())
check('v21 send offline guard + composer disabled reason from connectivity.error/fallback',
  (function () {
    const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('const newRemote = function () {'))
    return /if \(remoteConn && remoteConn\.state === 'offline'\) \{/.test(b)
      && /remoteHook\.reload\(\)/.test(b)
      && /setRemoteComposerError\(/.test(b)
  })()
  && /remoteDisabledReason = \(typeof remoteConn\.error === 'string' && remoteConn\.error\)\s*\?\s*remoteConn\.error\.slice\(0, 300\) : t\('remoteOfflineGeneric'\)/.test(src)
  && /if \(!remoteConfigured\) remoteDisabledReason = t\('remoteUnconfiguredHint'\)/.test(src))
check('v21 /new only sets that S optimistic marker; failure keeps tasks/marker and controlled error',
  /postJsonRemote\(REMOTE_NEW_URL, \{ dsh_session_id: sid \}\)/.test(src)
  && /next\[sid\] = \{ reset_at: resetAt \}/.test(src)
  && /setRemoteActionError\(\{ sessionId: sid, text: remoteErrorFor\(err, 'remoteNewFailed'\) \}\)/.test(src)
  && /if \(json && typeof json\.warning === 'string' && json\.warning\) \{[\s\S]{0,160}setRemoteNotice/.test(src))
check('v21 /refresh applies response connectivity then immediately reloads snapshot; rejects rapid second click with notice',
  /postJsonRemote\(REMOTE_REFRESH_URL, body\)/.test(src)
  && /if \(conn\) remoteHook\.applyConnectivity\(conn\)/.test(src)
  && /if \(json && json\.debounced === true\) setRemoteNotice\(\{ text: t\('remoteRefreshDebounced'\)/.test(src)
  && /nowMs - remoteRefreshLockRef\.current < REMOTE_REFRESH_DEBOUNCE_MS[\s\S]{0,180}remoteRefreshTooSoon/.test(src))
check('v21 verification code: only send response → in-memory ref Map {code,expires_at,createdAt}, keyed request.id',
  /const remoteCodesRef = useRef\(new Map\(\)\)/.test(src)
  && /remoteCodesRef\.current\.set\(requestId, \{ code: json\.verification_code, expires_at: expiresAt, createdAt: Date\.now\(\) \}\)/.test(src)
  && /const requestId = request && typeof request\.id === 'string' \? request\.id : ''/.test(src))
check('v21 verification code never persisted to localStorage/sessionStorage/drafts/log; not part of snapshot cache',
  (function () {
    const i = src.indexOf('remoteCodesRef.current.set(requestId')
    const after = i >= 0 ? src.slice(i, i + 420) : ''
    const hStart = src.indexOf('const handleRemoteSnapshot = function')
    const hEnd = src.indexOf('const handleRemoteUnavailable = function', hStart)
    const hBlock = hStart >= 0 && hEnd > hStart ? src.slice(hStart, hEnd) : ''
    const mStart = src.indexOf('function mergeRemoteKnown(')
    const mEnd = src.indexOf('function remoteRowSummary(', mStart)
    const mBlock = mStart >= 0 && mEnd > mStart ? src.slice(mStart, mEnd) : ''
    return !/localStorage|sessionStorage|writeLocal|console\.|JSON\.stringify/.test(after)
      && hBlock.indexOf('mergeRemoteKnown(remoteKnownRef.current, json, sid)') >= 0
      && mBlock.indexOf("known.set(sid, { snapshot: json, busy: remoteRowBusy(json, sid) })") >= 0
      && !/verification_code|remoteCodesRef\.current\.set/.test(hBlock)
      && !/verification_code|remoteCodesRef/.test(mBlock)
  })())
check('v21 verification code rendered only from codeEntry; snapshot/task/record never read verification_code',
  /h\(RemoteApprovalCard, \{ t: t, codeEntry: props\.codeEntry, now: props\.now \}\)/.test(src)
  && /const entry = props\.codeEntry/.test(src)
  && /typeof entry\.code !== 'string'/.test(src)
  && !/task\.verification_code|record\.verification_code|pending\.verification_code|r\.verification_code|item\.verification_code/.test(src)
  && /codeEntry: taskId \? codes\.get\(taskId\) : null/.test(src))
check('v21 code card: /relay <code> copy, expiry countdown, expired disables copy, waiting fallback',
  /copyText\('\/relay ' \+ entry\.code\)/.test(src)
  && /formatRemoteCountdown\(remaining\)/.test(src)
  && /disabled: expired, onClick: copy/.test(src)
  && /expired \? t\('remoteCodeExpired'\) : t\('remoteCodeExpiresIn'/.test(src)
  && /t\('remotePendingNoCode'\)/.test(src))
check('v21 snapshot refresh prunes in-memory codes when no longer pending (with stale-snapshot guard)',
  /function pruneRemoteCodes\(codes, snapshot\)[\s\S]{0,1200}generatedMs < entry\.createdAt - 1000[\s\S]{0,220}codes\.delete\(id\); changed = true/.test(src)
  && /if \(pruneRemoteCodes\(remoteCodesRef\.current, json\)\) setRemoteCodesTick/.test(src))
check('v21 snapshot.pending bar: global pending list, fixed /relay pending hint, task-code hint only via codes.has(id)',
  /Array\.isArray\(data\.pending\)/.test(src)
  && /t\('remotePendingHint'\)/.test(src)
  && /codes && typeof codes\.has === 'function' && codes\.has\(p\.id\)/.test(src)
  && /t\('remotePendingTitle', \{ n: pending\.length \}\)/.test(src)
  && /h\(RemotePendingItem, \{ key: key, t: t, item: item, now: props\.now \}\)/.test(src)
  && /remotePendingNoneOffline/.test(src) && /remotePendingNone/.test(src))
check('v21 pending/records types localized: task/pull/push/secret/other; unknown conservative; no verification field rendered in components',
  /function remoteTypeKey\(type\) \{[\s\S]{0,360}remoteTypeTask[\s\S]{0,120}remoteTypePull[\s\S]{0,120}remoteTypePush[\s\S]{0,120}remoteTypeSecret[\s\S]{0,100}remoteTypeOther/.test(src)
  && (function () { const b = src.slice(src.indexOf('function RemotePendingItem('), src.indexOf('function GroupMemberRunCard(')); return !/verification_code|secretValue|secret_result|unknown_secret|token/.test(b) })())
check('v21 task stream: states pending/queued/approved/running/uploading/downloading/completed/failed/denied/expired/unknown',
  /REMOTE_ACTIVE_STATES = \['pending', 'queued', 'approved', 'running', 'uploading', 'downloading'\]/.test(src)
  && /REMOTE_FAILED_STATES = \['failed', 'denied', 'expired'\]/.test(src)
  && /case 'approved': return 'remoteStateApproved'/.test(src) && /case 'uploading': return 'remoteStateUploading'/.test(src) && /case 'downloading': return 'remoteStateDownloading'/.test(src)
  && /default: return 'remoteStateUnknown'/.test(src)
  && /state === 'failed' \|\| state === 'denied' \|\| state === 'expired'/.test(src)
  && /role: 'alert'/.test(src))
check('v21 active remote tasks show Spinner + progress; disabled stop button with no click handler',
  /spin \? h\(Spinner\) : h\('span', \{ className: 'ec-pill-dot'/.test(src)
  && /className: 'ec-btn ec-remote-stop', disabled: true, title: t\('remoteStopUnsupported'\)/.test(src)
  && !/onStop|remote\/api\/cancel|\/cancel'/.test(src.slice(src.indexOf('function RemoteWorkspace('), src.indexOf('function buildRows('))))
check('v21 completed result plain text with pre-wrap; long text folds at >1200 chars / >14 lines with per-card state',
  /REMOTE_FOLD_CHARS = 1200/.test(src) && /REMOTE_FOLD_LINES = 14/.test(src)
  && /function remoteNeedsFold\(text, maxChars, maxLines\)/.test(src) && /function remoteFoldPreview\(text, maxChars, maxLines\)/.test(src)
  && (function () {
    const b = src.slice(src.indexOf('function CollapsibleText(props) {'), src.indexOf('function remoteConnectivityPill('))
    return b.indexOf('useState(false)') >= 0 && b.indexOf('remoteNeedsFold(text, maxChars, maxLines)') >= 0
      && b.indexOf('remoteFoldPreview(text, maxChars, maxLines)') >= 0 && b.indexOf("'aria-expanded': expanded") >= 0
      && b.indexOf("style: { whiteSpace: 'pre-wrap' }") >= 0
  })()
  && /\.ec-remote-result\{[^}]*white-space:pre-wrap/.test(css)
  && !/dangerouslySetInnerHTML/.test(src))
check('v21 records drawer: snapshot.records latest 30, dialog/mask/Esc/X, tool via DeepSeek, own ErrorBoundary, whitelist fields',
  /function RemoteRecordsDrawerInner\(props\)[\s\S]{0,900}data\.records\.slice\(0, 30\)/.test(src)
  && /role: 'dialog', 'aria-modal': 'true', 'aria-label': t\('remoteRecordsTitle'\)/.test(src)
  && /e\.key === 'Escape'/.test(src) && /className: 'ec-drawer-mask', onClick: props\.onClose/.test(src) && /ec-remote-drawer-close/.test(src)
  && /function RemoteRecordsDrawer\(props\) \{[\s\S]{0,160}h\(EcErrorBoundary/.test(src)
  && /r\.source === 'tool'[\s\S]{0,220}t\('remoteViaDeepSeek'\)/.test(src)
  && /function RemoteRecordCard\(props\) \{[\s\S]{0,2400}ec-remote-record-head/.test(src))
check('v21 ErrorBoundaries: remote-workspace resetKey selectedId + per-task + pending bar + composer + records',
  /h\(EcErrorBoundary, \{ key: 'remote-workspace', resetKey: selectedId, renderFallback: remoteFallback \}/.test(src)
  && /key: 'remote-pending-boundary'/.test(src) && /key: 'remote-composer-boundary'/.test(src)
  && /key: 'task-' \+ taskId/.test(src)
  && /key: 'remote-records'/.test(src)
  && /h\(EcErrorBoundary, \{\s*renderFallback: function \(err, retry\) \{\s*const msg = String\(\(err && err\.message\) \|\| err \|\| ''\)\.slice\(0, 200\)\s*return h\('div', \{ className: 'ec-drawer-layer' \}/.test(src))
check('v21 new-session marker: session flag or optimistic per-session map; reset_at shown; scoped by sessionId',
  /const pendingNew = !!\(session && session\.pending_new_session === true\) \|\| !!\(props\.pendingNew && props\.pendingNew\.sessionId === sessionId && sessionId\)/.test(src)
  && /const \[remoteNewOptimistic, setRemoteNewOptimistic\] = useState\(\{\}\)/.test(src)
  && /t\('remoteNewMarker'\)/.test(src) && /t\('remoteNewResetAt', \{ time: fmtTime\(resetAt\) \}\)/.test(src)
  && /delete next\[sid\]/.test(src) && /pendingNew\.sessionId === sessionId/.test(src))
check('v21 RemoteComposer: no model select, auto-grow, Enter/Shift+Enter/IME, approval checkbox, over-limit/offline/sending disabled, inline error dismiss',
  (function () { const b = src.slice(src.indexOf('function RemoteComposer(props) {'), src.indexOf('function RemoteRecordCard(props) {')); return /onChange: function \(e\) \{ if \(typeof props\.onChange === 'function'\) props\.onChange/.test(b) && /native\.isComposing \|\| e\.keyCode === 229 \|\| composingRef\.current/.test(b) && /onCompositionStart/.test(b) && /onCompositionEnd/.test(b) && /type: 'checkbox'/.test(b) && /disabled: sending/.test(b) && /draft\.length > MAX_MESSAGE_CHARS/.test(b) && /disabled: !canSend/.test(b) && /resizeNativeTextarea\(taRef\.current, draft\)/.test(b) && !/MODEL_OPTIONS|ec-model-select|modelLabel|props\.model/.test(b) && !/onStop|runningHere|busyOther/.test(b) })( ))
check('v21 RemoteComposer extras: 工作区 label + 需内网验证码批准 toggle + controlled error role=alert + clear error; no stop',
  (function () {
    const b = src.slice(src.indexOf('function RemoteComposer(props) {'), src.indexOf('function RemoteRecordCard(props) {'))
    return b.indexOf("t('remoteComposerWorkspace', { name: props.workspaceName || t('remoteComposerNoWorkspace') })") >= 0
      && b.indexOf("h('span', null, t('remoteApprovalToggle'))") >= 0
      && b.indexOf("className: 'ec-composer-error', role: 'alert'") >= 0
      && b.indexOf("if (typeof props.onDismissError === 'function') props.onDismissError()") >= 0
      && src.indexOf("className: 'ec-btn ec-remote-stop', disabled: true") >= 0
  })())
check('v21 composer sends only when online/configured/session exists; offline/disabled reason rendered as controlled text',
  /if \(!selectedId\) remoteDisabledReason = t\('placeholderNoSession'\)\s*else if \(!remoteConfigured\) remoteDisabledReason = t\('remoteUnconfiguredHint'\)\s*else if \(remoteConn && remoteConn\.state === 'offline'\) \{/.test(src)
  && /if \(!selectedId\) remotePlaceholder = t\('placeholderNoSession'\)\s*else if \(!remoteConfigured\) remotePlaceholder = t\('remotePlaceholderUnconfigured'\)\s*else if \(remoteConn && remoteConn\.state === 'offline'\) remotePlaceholder = t\('remotePlaceholderOffline'\)/.test(src))
check('v21 intranet row summaries use only whitelisted remote fields and employeeRunning from remote cache; gemini/deepseek branches unchanged',
  (function () {
    const sum = src.slice(src.indexOf('function remoteRowSummary(snapshot, sessionId, t) {'), src.indexOf('function remoteRemainingMinutes('))
    const br = src.slice(src.indexOf("} else if (employee === 'intranet') {"), src.indexOf("} else {\n          const dir = baseName(s.cwd)", src.indexOf('function buildRows(')))
    return sum.indexOf('remoteSummaryPendingNew') >= 0 && sum.indexOf('last.title || last.user_text') >= 0
      && br.indexOf('summary = remoteRowSummary(remoteSnap, s.id, t)') >= 0 && br.indexOf('remoteBusy =') >= 0
      && src.indexOf(": (employee === 'intranet' ? remoteBusy : running)") >= 0
      && /showBind: employee === 'gemini' && bound/.test(src)
  })())
check('v21 knownRemote cache is per-session and updated from snapshots with busy; cleared nowhere globally',
  /const remoteKnownRef = useRef\(new Map\(\)\)/.test(src)
  && /mergeRemoteKnown\(remoteKnownRef\.current, json, sid\)/.test(src)
  && /function mergeRemoteKnown\(known, json, currentSid\)[\s\S]{0,500}known\.set\(sid, \{ snapshot: json, busy: remoteRowBusy\(json, sid\) \}\)/.test(src)
  && /buildRows\(visible, known, statuses, 'deepseek', t, activeSessionId, remoteKnownRef\.current\)/.test(src))
check('v21 remote slash keys: every remote* literal exists in zhNative and enBase', (function () {
  const keys = [...new Set([...src.matchAll(/'(remote[A-Z][A-Za-z0-9]*)'/g)].map(m => m[1]))]
  const enStart = src.indexOf('const enBase = {')
  const enEnd = src.indexOf('const en = Object.assign')
  const enBlock = src.slice(enStart, enEnd)
  const missingZh = keys.filter(k => !dictKeys.has(k))
  const missingEn = keys.filter(k => !new RegExp('^\\s{6}' + k + ':', 'm').test(enBlock))
  globalThis.__v21MissingEn = missingEn
  return keys.length > 80 && missingZh.length === 0 && missingEn.length === 0
})())
const v21MissingEn = globalThis.__v21MissingEn || []
check('v21 enBase remote coverage detail', v21MissingEn.length === 0, v21MissingEn.join(', '))
for (const v of ['ec-avatar-badge', 'ec-statusdot--ok', 'ec-statusdot--offline', 'ec-pill--ok', 'ec-pill--offline', 'ec-remote', 'ec-remote-stream', 'ec-remote-stream-inner', 'ec-remote-user-row', 'ec-remote-user-bubble', 'ec-remote-card', 'ec-remote-pending', 'ec-remote-pending--empty', 'ec-remote-pending--error', 'ec-remote-code-card', 'ec-remote-code-card--expired', 'ec-remote-code', 'ec-remote-code-expired', 'ec-remote-copy-relay', 'ec-remote-progress', 'ec-remote-result', 'ec-remote-stop', 'ec-remote-error', 'ec-remote-marker', 'ec-remote-composer', 'ec-remote-composer-top', 'ec-remote-approval', 'ec-remote-records-drawer', 'ec-remote-drawer-close', 'ec-remote-record', 'ec-remote-record-head', 'ec-remote-record-text', 'ec-remote-empty', 'ec-remote-loading', 'ec-remote-chip', 'ec-remote-fold', 'ec-remote-rawstate', 'ec-remote-hint-warn']) {
  check('v21 CSS has .' + v, new RegExp('\\.' + v + '(?![a-z0-9-])').test(css))
}
check('v21 remote CSS only uses real --dsw-alias tokens (no invented state-warning-primary)',
  !/--dsw-alias-state-warning-primary/.test(src)
  && /--dsw-alias-state-success-primary/.test(css) && /--dsw-alias-state-warn-primary/.test(css) && /--dsw-alias-state-error-primary/.test(css) && /--dsw-alias-state-idle-primary/.test(css) && /--dsw-alias-brand-primary/.test(css)
  && /\.ec-remote\{--ec-gemini-accent:var\(--dsw-alias-brand-primary\)\}/.test(css))
check('v21 remote code has no dangerous HTML injection or console logging',
  !/dangerouslySetInnerHTML|console\.log\(/.test(src))
check('v21 remote search allows both send headers on every POST and no direct public network access', (function () {
  const b = src.slice(src.indexOf('function postJsonRemote(url, body)'), src.indexOf('function remoteErrorText('))
  return /x-dsh-employee-center': '1'/.test(b) && /REMOTE_SEND_URL/.test(src) && !/https?:\/\//.test(b)
})())

// --- 8c. task-8 v2.1 UI review fixes ---------------------------------------
check('task8 fix1 remoteRowBusy is strictly per-session: all tasks, pending caller match, no active_count/last-only', (function () {
  const b = src.slice(src.indexOf('function remoteRowBusy(snapshot, sessionId) {'), src.indexOf('function remoteTaskTimeMs('))
  return !/return Number\(snapshot\.active_count\)/.test(b) && !/remoteLastTask\(snapshot\)/.test(b)
    && b.indexOf("if (tasks.some(function (t) { return t && REMOTE_ACTIVE_STATES.indexOf(t.state) !== -1 })) return true") >= 0
    && b.indexOf("return !!(sessionId && pending.some(function (p) { return p && p.caller_session_id === sessionId }))") >= 0
})())
check('task8 fix1 workspace-node running follows employeeRunning (rows carry per-session busy)', (function () {
  return src.indexOf("typeof r.employeeRunning === 'boolean' ? r.employeeRunning : r.running") >= 0
    && /else if \(employee === 'intranet'\) \{[\s\S]{0,420}summary = remoteRowSummary\(remoteSnap, s\.id, t\)[\s\S]{0,160}remoteBusy/.test(src)
    && /: \(employee === 'intranet' \? remoteBusy : running\)/.test(src)
})())
check('task8 fix2 useRemoteSnapshot: no snapshot fetch for unselected idle on mount/session switch/visible; only intranet, active>0 background or explicit reload', (function () {
  const b = src.slice(src.indexOf('function useRemoteSnapshot('), src.indexOf('function snapshotUrl('))
  return /const immediate = nonceChanged \|\| employee === 'intranet'/.test(b)
    && !/sessionChanged/.test(b) && !/currentSid && !dataRef\.current/.test(b) && !/prevSessionRef/.test(b)
    && /if \(employee === 'intranet' \|\| lastActiveCount\(\) > 0\) tick\(\)/.test(b)
    && /if \(immediate\) tick\(\)\s*else schedule\(\)/.test(b)
    && /if \(immediate \|\| lastActiveCount\(\) > 0\) \{/.test(b)
    && /const delay = remotePollDelay\(employee, lastActiveCount\(\), avail\)/.test(b)
    && /if \(!avail\) return undefined/.test(b)
    && /controller\.abort\(\)/.test(b)
    && /e\.name === 'AbortError'\) return/.test(b)
})())
check('task8 fix2 old problematic onVisibility/immediate clauses removed globally', (function () {
  const b = src.slice(src.indexOf('function useRemoteSnapshot('), src.indexOf('function snapshotUrl('))
  return !/\|\| \(currentSid && !dataRef\.current\)\) tick\(\)/.test(b)
    && !/const immediate = nonceChanged \|\| employee === 'intranet' \|\| !!\(currentSid && \(sessionChanged \|\| !dataRef\.current\)\)/.test(b)
})())
check('task8 fix3 cross-session cache: current full snapshot + records(type task)/pending grouped by caller, merged/seed only, no invention', (function () {
  const b = src.slice(src.indexOf('function mergeRemoteKnown('), src.indexOf('function remoteRowSummary('))
  const helper = src.slice(src.indexOf('function mergeRemoteTaskLists('), src.indexOf('function remoteStaleIdleTasks('))
  return /if \(sid\) known\.set\(sid, \{ snapshot: json, busy: remoteRowBusy\(json, sid\) \}\)/.test(b)
    && b.indexOf("if (!r || r.type !== 'task') return") >= 0
    && b.indexOf("if (!cid || cid === sid) return") >= 0
    && b.indexOf('mergeRemoteTaskLists(prevTasks, recordsByCaller.get(caller) || [], pendingTasks)') >= 0
    && b.indexOf('pending: callerPending') >= 0
    && b.indexOf('const nextSnap = Object.assign({}, prevSnap, {') >= 0
    && b.indexOf('mergedTasks = remoteStaleIdleTasks(mergedTasks)') >= 0
    && b.indexOf('if (key === sid || callers.has(key) || !entry) return') >= 0
    && b.indexOf('busy: false,') >= 0
    && helper.indexOf('function mergeRemoteTaskLists(prevTasks, recordTasks, pendingTasks)') >= 0
    && helper.indexOf('remoteTaskTimeMs(a)') >= 0 && helper.indexOf('remoteTaskTimeMs(b)') >= 0
    && helper.indexOf('return ta - tb') >= 0
    && src.indexOf('mergeRemoteKnown(remoteKnownRef.current, json, sid)') >= 0
})())
check('task8 fix4 RemotePendingBar hasTaskCode filters p.caller_session_id === props.sessionId; RemoteWorkspace passes sessionId', (function () {
  const b = src.slice(src.indexOf('function RemotePendingBar(props) {'), src.indexOf('function RemoteApprovalCard(props) {'))
  return b.indexOf("p && p.type === 'task' && p.caller_session_id === props.sessionId && codes && typeof codes.has === 'function' && codes.has(p.id)") >= 0
    && /h\(RemotePendingBar, \{ t: t, sessionId: sessionId,/.test(src)
})())
check('task8 fix5 remote stream auto-follow: stable ref + onScroll near<48 + content/session effects + ec-jump', (function () {
  const b = src.slice(src.indexOf('function RemoteWorkspace(props) {'), src.indexOf('function buildRows('))
  return b.indexOf('const streamRef = useRef(null)') >= 0
    && b.indexOf('const nearBottomRef = useRef(true)') >= 0
    && b.indexOf('const contentSig = tasks.map(function (t) {') >= 0
    && b.indexOf('const onStreamScroll = function (e) {') >= 0
    && b.indexOf('(height - top - client) < 48') >= 0
    && b.indexOf("el.scrollTo({ top: top, behavior: 'auto' })") >= 0
    && /useEffect\(function \(\) \{\s*nearBottomRef\.current = true\s*setShowJump\(false\)\s*scrollRemoteToBottom\(\)\s*\}, \[sessionId\]\)/.test(b)
    && /useEffect\(function \(\) \{\s*if \(!nearBottomRef\.current\) return\s*scrollRemoteToBottom\(\)\s*\}, \[contentSig\]\)/.test(b)
    && b.indexOf("ref: streamRef, className: 'ec-remote-stream', onScroll: onStreamScroll") >= 0
    && b.indexOf("key: 'jump', type: 'button', className: 'ec-jump'") >= 0
    && b.indexOf("'↓ ' + t('backToLatest')") >= 0
    && b.indexOf("className: 'ec-remote-stream-wrap'") >= 0
    && /\.ec-remote-stream-wrap\{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column\}/.test(css)
})())
check('task8 fix6 remote short-id copy feedback resets on sessionId/remoteSessionId change', (function () {
  const b = src.slice(src.indexOf('function RemoteWorkspace(props) {'), src.indexOf('function buildRows('))
  return /useEffect\(function \(\) \{ setRemoteCopy\(''\) \}, \[sessionId, remoteSessionId\]\)/.test(b)
})())
check('task8 fix6 connectivity-related send failures + offline/not-configured guards trigger immediate snapshot reload; draft/error preserved', (function () {
  const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('const newRemote = function () {'))
  const cStart = b.indexOf('}).catch(function (err) {')
  const c = cStart >= 0 ? b.slice(cStart) : ''
  const helper = src.slice(src.indexOf('function remoteErrorNeedsRefresh(err) {'), src.indexOf('function statusInfo('))
  return /if \(remoteConn && remoteConn\.state === 'offline'\) \{[\s\S]{0,420}remoteHook\.reload\(\)\s*return/.test(b)
    && /if \(!remoteConfigured\) \{[\s\S]{0,240}setRemoteComposerError[\s\S]{0,120}remoteHook\.reload\(\)\s*return/.test(b)
    && /if \(remoteErrorNeedsRefresh\(err\)\) remoteHook\.reload\(\)/.test(c)
    && /setRemoteComposerError\(\{ sessionId: sid, text: remoteErrorFor\(err, 'remoteSendFailed'\) \}\)/.test(c)
    && !/remoteDraftsRef\.current\.delete/.test(c)
    && helper.indexOf("err.name === 'RemoteNetworkError'") >= 0
    && helper.indexOf('err.status === 502 || err.status === 503 || err.status === 504') >= 0
    && helper.indexOf("code === 'REMOTE_UNAVAILABLE'") >= 0 && helper.indexOf("code === 'NOT_CONFIGURED'") >= 0
    && helper.indexOf("code === 'OFFLINE'") >= 0
    && /err\.code = json && typeof json\.code === 'string' && json\.code\s*\?\s*json\.code\s*:\s*\(json && typeof json\.error === 'string' \? json\.error : ''\)/.test(src)
})())

// --- v3 G2 group chat UI (task-9) -----------------------------------------
const groupJs = src.slice(src.indexOf('function GroupListPaneInner('), src.indexOf('function buildRows('))
const pageJs = src.slice(src.indexOf('function EmployeeCenterPage('), src.indexOf('function EmployeeCenterRoot('))
const groupPollJs = src.slice(src.indexOf('function useGroupSnapshot('), src.indexOf('function snapshotUrl('))
const composerJs = src.slice(src.indexOf('function GroupComposer('), src.indexOf('function groupDistributionForm('))
  const distributionJs = src.slice(src.indexOf('function groupDistributionForm('), src.indexOf('function EmployeeManagerDrawerInner('))
const memoryJs = src.slice(src.indexOf('function groupMemoryKindKey('), src.indexOf('function GroupWorkspace('))
const workspaceJs = src.slice(src.indexOf('function GroupWorkspace('), src.indexOf('function buildRows('))
check('task9 group API endpoints declared exactly (snapshot/list/create/update/send/cancel/claim-code/memory save/delete)', [
  ["GROUP_SNAPSHOT_URL", '/agy-panel/api/group/snapshot'], ["GROUP_MEMORY_LIST_URL", '/agy-panel/api/group/memory/list'],
  ["GROUP_CREATE_URL", '/agy-panel/api/group/create'], ["GROUP_UPDATE_URL", '/agy-panel/api/group/update'],
  ["GROUP_SEND_URL", '/agy-panel/api/group/send'], ["GROUP_CANCEL_URL", '/agy-panel/api/group/cancel'],
  ["GROUP_CLAIM_CODE_URL", '/agy-panel/api/group/claim-code'], ["GROUP_MEMORY_SAVE_URL", '/agy-panel/api/group/memory/save'],
  ["GROUP_MEMORY_DELETE_URL", '/agy-panel/api/group/memory/delete'],
].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 }), 'all 9 group endpoints')
const getJsonJs = src.slice(src.indexOf('function getJsonSameOrigin('), src.indexOf('function statusInfo('))
check('task9 group GET helper: same-origin/no-store/accept only, no POST/method override; controlled serverMessage/code preserved', getJsonJs.indexOf('credentials: \'same-origin\'') >= 0 && getJsonJs.indexOf('cache: \'no-store\'') >= 0 && getJsonJs.indexOf('headers: { accept: \'application/json\' }') >= 0 && getJsonJs.indexOf('method:') === -1 && getJsonJs.indexOf('err.serverMessage = message ? message.slice(0, 300) : \'\'') >= 0 && getJsonJs.indexOf("err.status = res.status") >= 0)
   check('v8 room/group POST uses existing postJsonRemote (JSON + accept + x-dsh-employee-center + same-origin/no-store); native room sends carry anchor via withRoomAnchor', src.indexOf("headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' }") >= 0 && /const createGroup = function[\s\S]{0,420}postJsonRemote\(GROUP_CREATE_URL, payload\)/.test(pageJs) && /const payload = \{ name: name \}[\s\S]{0,140}if \(selectedId\) payload\.source_session_id = selectedId/.test(pageJs) && /const sendGroupMessage = function \(payload\) \{[\s\S]{0,180}postJsonRemote\(GROUP_SEND_URL, withRoomAnchor\(payload\)\)/.test(pageJs) && /const cancelGroupRun = function[\s\S]{0,220}postJsonRemote\(GROUP_CANCEL_URL, body\)/.test(pageJs) && pageJs.indexOf('const withRoomAnchor = function (payload) {') >= 0 && pageJs.indexOf("body.group_id.indexOf('r-') === 0 && !body.anchor_session_id") >= 0)
check('task9 group route preview mirrors G1 slimming: no keyword auto-call; no-@ falls back to default member/DeepSeek; intranet keywords only switch DS channel; override rules intact', src.indexOf("const GROUP_DEFAULT_INTRANET_KEYWORDS = ['内网', '内网库', '内网服务器', '内网数据库', '线上环境', '测试服', '跳板机', '发版', '部署到内网', '远程验证', '出差DS', '出差 DS', '内网DS', '内网 DS']") >= 0 && src.indexOf('function groupPreviewRoute(group, text, override)') >= 0 && src.indexOf("error: 'NO_AVAILABLE_MEMBER'") >= 0 && src.indexOf("error: 'INVALID_OVERRIDE'") >= 0 && src.indexOf('group.autoCall !== false') === -1 && src.indexOf('const fallback = defaults.length > 0 ? defaults : [enabled[0].id]') >= 0 && src.indexOf("routeReason.push('未点名，由默认成员 '") >= 0 && src.indexOf('intranetHits.length > 0 && deepseekMember && fallback.indexOf(deepseekMember.id) !== -1') >= 0 && src.indexOf('routeReason: [\'用户手动指定本轮成员\']') >= 0 && src.indexOf('hasAllMention') >= 0 && src.indexOf('hasIntranetMention') >= 0 && src.indexOf('groupKeywordHits(textLower, m.keywords)') === -1)
check('task9 group callMode/status helpers localised', ['groupCallModeAll', 'groupCallModeAuto', 'groupCallModeChannel', 'groupCallModeFallback', 'groupCallModeMention', 'groupStatusQueued', 'groupStatusRunning', 'groupStatusPendingApproval', 'groupStatusNeedsUser', 'groupStatusFailed', 'groupStatusTimeout', 'groupStatusCancelled', 'groupStatusDone', 'groupStatusPartial'].every(function (k) { return src.indexOf(k + ':') >= 0 }))
check('v20/v22 model members are DeepSeek/Gemini/ChatGPT(codex) only (HTTP employee removed): constant filter; drawer rows use filter; no HTTP test/add UI; intranet channel is not a member row', src.indexOf("const GROUP_ACTIVE_MODEL_PROVIDERS = ['deepseek', 'gemini', 'codex']") >= 0 && src.indexOf('openai-compatible') === -1 && src.indexOf('EMPLOYEE_TEST_URL') === -1 && src.indexOf('ec-employee-add') === -1 && src.indexOf('ec-employee-test') === -1 && src.indexOf('return list.filter(function (m) { return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1 })') >= 0 && distributionJs.indexOf('members: groupModelMembers(g).map') >= 0 && distributionJs.indexOf('const memberRows = form.members.map') >= 0 && groupJs.indexOf("m.provider === 'intranet'") === -1 && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf("kind: 'intranet'") === -1)
check('v20 Phase 1a v19 group thinking/process UI removed: no live thinking panel, detail fold, or v19 CSS/keys', src.indexOf('ec-group-live-progress') === -1 && src.indexOf('ec-group-detail-fold') === -1 && src.indexOf('ec-group-thinking-body') === -1 && src.indexOf('groupProcessStatusText') === -1 && src.indexOf('groupLiveThinkingTitle') === -1 && src.indexOf('groupThinkingFoldLabel') === -1)
check('task9 group snapshot hook: 1s recursive timer, only active, visibility hidden clears/aborts, visible ticks, in-flight de-dupe, reqSeq stale guard, keeps old group on error', src.indexOf('const GROUP_POLL_MS = 1000') >= 0 && groupPollJs.indexOf('if (!activeBool) return undefined') >= 0 && groupPollJs.indexOf('timer = setTimeout(tick, GROUP_POLL_MS)') >= 0 && groupPollJs.indexOf('if (disposed || inFlight || isHidden()) return') >= 0 && groupPollJs.indexOf('document.addEventListener(\'visibilitychange\', onVisibility)') >= 0 && groupPollJs.indexOf('document.removeEventListener(\'visibilitychange\', onVisibility)') >= 0 && groupPollJs.indexOf('controller.abort()') >= 0 && groupPollJs.indexOf('if (disposed || seq !== reqSeq) return') >= 0 && groupPollJs.indexOf('group: json.group && typeof json.group === \'object\' ? json.group : prev.group') >= 0 && groupPollJs.indexOf('loading: false,') >= 0 && groupPollJs.indexOf('error: msg,') >= 0 && groupPollJs.indexOf('schedule()') >= 0)
   check('v8 room group mode pauses private bindings/session/remote polling and private clock; group snapshot carries room title hint', pageJs.indexOf('useBindingsSummary(!groupMode || !!awaiting || !!sendingFor, summaryNonce)') >= 0 && pageJs.indexOf('useRemoteSnapshot(selectedId, effectiveEmployee, healthAvailable && (!groupMode || remoteKnownRef.current.has(selectedId))') >= 0 && pageJs.indexOf('useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode })') >= 0 && pageJs.indexOf('useNow(!groupMode && (!!activeTurn || runningHere || awaitingHere || codexRunningHere || codexAwaitingHere))') >= 0 && pageJs.indexOf('const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)') >= 0)
   check('v8 group mode is room-internal: enterGroupMode switches the current room via applyRoomMode; group entry never persists a fake employee', (function () { const m = /const enterGroupMode = function \(\) \{([\s\S]*?)\n      \}/.exec(pageJs); if (!m) return false; const b = m[1]; return b.indexOf('currentRoomId()') >= 0 && b.indexOf("applyRoomMode(rid, 'group', anchor, true)") >= 0 && pageJs.indexOf('const applyRoomMode = function (roomId, mode, anchorId, persist) {') >= 0 && pageJs.indexOf('roomModeFromState(groupMode, effectiveEmployee)') >= 0 && pageJs.indexOf('writeRoomMode(roomId, mode)') >= 0 && !/writeLocal\([^\n]*LS_LAST_EMPLOYEE/.test(b) })(), 'group mode is local, no fake employee')
   check('v8 unified room list replaces separate group list/rail/mobile strip/create dialog; RoomModeBar has accessible pressed state', pageJs.indexOf('h(RoomModeBar, {') >= 0 && pageJs.indexOf('ec-ws--room') >= 0 && pageJs.indexOf("h(GroupListPane,") === -1 && pageJs.indexOf("h(EmployeeRail,") === -1 && pageJs.indexOf("h(MobileStrip,") === -1 && pageJs.indexOf("h(GroupCreateDialog,") === -1 && (pageJs.match(/h\(SessionsPane/g) || []).length >= 3 && src.indexOf('function RoomModeBar(props)') >= 0 && src.indexOf("'aria-pressed': active ? 'true' : 'false'") >= 0 && src.indexOf("aria-label': t('roomModeLabel')") >= 0)
   check('v8 Host hiddenSessionIds + lazy group refs filter internal hub/clarify out of the unified room list', pageJs.indexOf('const groupHubIdsRef = useRef(new Set())') >= 0 && pageJs.indexOf("const addGroupHubId = function (id)") >= 0 && pageJs.indexOf('if (groupState.group && groupState.group.hubSessionId) addGroupHubId(groupState.group.hubSessionId)') >= 0 && pageJs.indexOf('if (groupState.group && groupState.group.clarifySessionId) addGroupHubId(groupState.group.clarifySessionId)') >= 0 && pageJs.indexOf('const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : []') >= 0 && pageJs.indexOf('const hiddenSet = new Set(hidden)') >= 0 && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0 && pageJs.indexOf('[sessionsState, workspaces, selectedId, mainViewId, groupHubVersion, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor]') >= 0)
check('task9 claim-code: single attempt Set before POST, code/error only in refs/Maps, attempted kept while pending; one try per run/member key', pageJs.indexOf('const groupCodesRef = useRef(new Map())') >= 0 && pageJs.indexOf('const groupClaimErrorsRef = useRef(new Map())') >= 0 && pageJs.indexOf('const groupClaimAttemptedRef = useRef(new Set())') >= 0 && pageJs.indexOf('if (groupClaimAttemptedRef.current.has(key)) return') >= 0 && /groupClaimAttemptedRef\.current\.has\(key\)\) return\s*\n\s*groupClaimAttemptedRef\.current\.add\(key\)\s*\n\s*claimGroupCode\(groupSelectedGroup\.id, run\.id, m\.memberId, key\)/.test(pageJs) && /postJsonRemote\(GROUP_CLAIM_CODE_URL, \{ group_id: gid, run_id: runId, member_id: memberId \}\)/.test(pageJs) && pageJs.indexOf('groupClaimAttemptedRef.current.add(key)') >= 0)
check('task9 claim-code success stores code+expiry only in in-memory Map and reloads; 410 message from postJsonRemote -> claimErrors Map (no retry loop)', pageJs.indexOf("groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === 'string' ? json.expires_at : '', createdAt: Date.now() })") >= 0 && pageJs.indexOf("groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, 'groupClaimUnavailable'))") >= 0 && pageJs.indexOf("setGroupCodesTick(function (v) { return v + 1 })") >= 0 && pageJs.indexOf('reloadGroups()') >= 0 && pageJs.indexOf('claimCardKey') === -1)
check('task9 claim code cleanup prunes old keys when pending set changes/terminal; no code in localStorage/snapshot; no verification_code in group block', /const pendingKeys = new Set\(\)[\s\S]{0,900}if \(!pendingKeys\.has\(k\)\) \{ groupCodesRef\.current\.delete\(k\); changed = true \}/.test(pageJs) && /groupClaimErrorsRef\.current\.forEach\(function \(v, k\) \{ if \(!pendingKeys\.has\(k\)\) \{ groupClaimErrorsRef\.current\.delete\(k\); changed = true \} \}\)/.test(pageJs) && pageJs.indexOf('groupCodesRef') >= 0 && !/writeLocal\([^\n]*group/i.test(pageJs) && !/localStorage[^\n]*(groupCodes|expires_at|claim)/i.test(pageJs) && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf('verification_code') === -1 && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf('verificationCode') === -1 && groupJs.indexOf('verification_code') === -1 && !/storeGroupCode|persistGroup/.test(pageJs))
check('task9 group workspace: no dangerouslySetInnerHTML/innerHTML; local ErrorBoundary around list/create/drawers/workspace/message cards/run cards/composer', !/dangerouslySetInnerHTML|innerHTML\s*=/.test(groupJs + pageJs) && /function GroupListPane\(props\)[\s\S]{0,900}h\(EcErrorBoundary/.test(groupJs) && /function GroupCreateDialog\(props\)[\s\S]{0,1200}h\(EcErrorBoundary/.test(groupJs) && /function GroupDistributionDrawer\(props\)[\s\S]{0,1600}h\(EcErrorBoundary/.test(groupJs) && /function GroupMemoryDrawer\(props\)[\s\S]{0,1600}h\(EcErrorBoundary/.test(groupJs) && workspaceJs.indexOf("key: 'msg-' + key") >= 0 && workspaceJs.indexOf('renderFallback: runFallback') >= 0 && workspaceJs.indexOf("key: 'group-composer-boundary'") >= 0 && workspaceJs.indexOf('h(GroupDistributionDrawer,') >= 0 && workspaceJs.indexOf('h(GroupMemoryDrawer,') >= 0)
check('task9 composer: predicted route via groupPreviewRoute, manual override only when manual, request_id fresh, sending guard, draft retained on error', composerJs.indexOf('const autoRoute = groupPreviewRoute(group, draft)') >= 0 && composerJs.indexOf('groupPreviewRoute(group, draft, { members: validManualMembers, deepseekChannel: manualDsChannel })') >= 0 && composerJs.indexOf('const manualOverrideOf = function ()') >= 0 && composerJs.indexOf('if (override) payload.override = { members: override.members.slice(), deepseekChannel: override.deepseekChannel }') >= 0 && composerJs.indexOf('request_id: groupMakeRequestId()') >= 0 && composerJs.indexOf('if (!canSend) return') >= 0 && composerJs.indexOf("remoteErrorText(t, err, 'groupSendFailed')") >= 0 && composerJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerJs.indexOf("if (groupRef.current === gid && draftRef.current === text) { draftRef.current = ''; setDraftState('') }") >= 0 && composerJs.indexOf("setError('')") >= 0 && composerJs.indexOf('e.nativeEvent') >= 0 && composerJs.indexOf('native.isComposing || e.keyCode === 229 || composingRef.current') >= 0 && composerJs.indexOf('if (e.shiftKey) return') >= 0 && composerJs.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && composerJs.indexOf('disabled: !canSend') >= 0)
check('task9 composer predicted chips never render intranet as a member: only enabled model members + DS channel suffix/local toggle', composerJs.indexOf('const allModelMembers = groupModelMembers(group)') >= 0 && composerJs.indexOf('const enabledMembers = allModelMembers.filter') >= 0 && composerJs.indexOf("t('groupChipIntranetSuffix')") >= 0 && composerJs.indexOf("t('groupToggleDsChannel')") >= 0 && composerJs.indexOf('groupDsLocal') >= 0 && composerJs.indexOf('groupDsIntranet') >= 0 && composerJs.indexOf("m.provider === 'deepseek'") >= 0)
  check('task9 distribution: form fields from allowed model members; save payload explicit authorized fields only (no name/hub/cwd/spread of original); resetDefaults separate', distributionJs.indexOf('group_id: group.id, autoCall:') >= 0 && distributionJs.indexOf('approval: src.approval === \'intranet\' ? \'intranet\' : \'local\', memberTimeoutSec: timeoutUnlimited ? null : Math.round(timeout),') >= 0 && distributionJs.indexOf('memberTimeoutUnlimited: g.memberTimeoutSec === null || g.memberTimeoutSec === undefined,') >= 0 && distributionJs.indexOf('const timeoutUnlimited = src.memberTimeoutUnlimited === true') >= 0 && distributionJs.indexOf('intranetKeywords: intranetKeywords, members: members,') >= 0 && distributionJs.indexOf("id: m.id, provider: m.provider, displayName: m.displayName,") >= 0 && distributionJs.indexOf('roleName: m.roleName.trim(), prompt: m.prompt, keywords: kws,') >= 0 && distributionJs.indexOf('defaultCall: m.defaultCall === true, enabled: m.enabled !== false,') >= 0 && distributionJs.indexOf('defaultChannel: m.defaultChannel, supportedChannels: m.supportedChannels,') >= 0 && distributionJs.indexOf("props.onSave({ group_id: group.id, resetDefaults: true })") >= 0 && distributionJs.indexOf('hubSessionId:') === -1 && distributionJs.indexOf('cwd:') === -1 && distributionJs.indexOf('Spread') === -1 && !/Object\.assign\(\{\}, m\s*,/.test(distributionJs.slice(distributionJs.indexOf('const validateAndBuild = function'), distributionJs.indexOf('const save = function ()'))))
  check('task9 distribution: local basic validation (timeout/keyword counts/lengths), backend errors controlled and preserve form; saved only affects future runs; no enabled/default warning semantics via preview', distributionJs.indexOf('const timeoutUnlimited = src.memberTimeoutUnlimited === true') >= 0 && distributionJs.indexOf('if (!timeoutUnlimited && (!Number.isFinite(timeout) || timeout < 30 || timeout > 1800)) return { error: t(\'groupDistTimeoutInvalid\') }') >= 0 && distributionJs.indexOf("checked: form.memberTimeoutUnlimited === true") >= 0 && distributionJs.indexOf("t('groupDistTimeoutUnlimitedHint')") >= 0 && distributionJs.indexOf('if (intranetKeywords.length > 30)') >= 0 && distributionJs.indexOf('if (kws.length > 30)') >= 0 && distributionJs.indexOf('if (kws.some(function (k) { return k.length > 40 }))') >= 0 && distributionJs.indexOf('setNotice(t(\'groupDistSaved\'))') >= 0 && distributionJs.indexOf('setNotice(\'\'); setError(remoteErrorText(t, err, \'groupDistSaveFailed\'))') >= 0 && distributionJs.indexOf('setNotice(t(\'groupDistResetDone\'))') >= 0 && src.indexOf('仅对之后的任务生效。') >= 0)
check('task9 memory drawer: on-demand GET only (never in 1s polling), scope filter global or this group, tabs isolate, no other group display', memoryJs.indexOf('getJsonSameOrigin(GROUP_MEMORY_LIST_URL') >= 0 && groupPollJs.indexOf('memory/list') === -1 && memoryJs.indexOf('const allowed = memories.filter(function (m) { return m && groupMemoryScopeAllowed(m, groupId) })') >= 0 && memoryJs.indexOf("if (tab === 'profile') return m.scope === 'global' && groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf("if (tab === 'global') return m.scope === 'global' && !groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf("return m.scope === groupScope") >= 0 && memoryJs.indexOf('const scopeOptions = groupId') >= 0 && memoryJs.indexOf("scopeOptions = groupId\n        ? [{ value: groupScope, label: t('groupMemoryThisGroup') }, { value: 'global', label: t('groupMemoryGlobal') }]") >= 0 && memoryJs.indexOf('group:g-other') === -1)
check('task9 memory save: editor validation + group_id + allowed scope/kind/title/content/tags/pinned; sensitive error controlled keeps editor; pin passes full original fields + flipped pinned; delete by id only', memoryJs.indexOf('else if (editor.scope !== \'global\' && editor.scope !== groupScope) localError = t(\'groupMemoryScopeInvalid\')') >= 0 && memoryJs.indexOf('group_id: groupId, scope: editor.scope === \'global\' ? \'global\' : groupScope,') >= 0 && memoryJs.indexOf('kind: editor.kind, title: title, content: content, tags: tags, pinned: !!editor.pinned,') >= 0 && memoryJs.indexOf('setSaving(false); setEditorError(remoteErrorText(t, err, \'groupMemorySaveFailed\'))') >= 0 && memoryJs.indexOf('setEditorError') >= 0 && /setSaving\(false\); setEditorError\(remoteErrorText\(t, err, 'groupMemorySaveFailed'\)\)\s*\n\s*\}/.test(memoryJs) && memoryJs.indexOf('id: m.id, group_id: groupId, scope: m.scope, kind: m.kind, title: m.title || \'\',') >= 0 && memoryJs.indexOf('content: m.content || \'\', tags: Array.isArray(m.tags) ? m.tags.slice() : [], pinned: m.pinned !== true,') >= 0 && memoryJs.indexOf('Promise.resolve().then(function () { return props.onDeleteMemory(m.id) })') >= 0 && memoryJs.indexOf('window.confirm') === -1 && memoryJs.indexOf(' dangerouslySetInnerHTML') === -1)
check('task9 memory footer/seed: local-only note; Remember opens prefilled editor without auto-save; explicit Save required', memoryJs.indexOf('groupMemoryFooter') >= 0 && src.indexOf('仅保存在本机，不保存密钥/验证码。') >= 0 && memoryJs.indexOf('setEditor({\n          id: \'\', kind: seed.kind || \'note\', title: seed.title || \'\', content: seed.content || \'\',') >= 0 && workspaceJs.indexOf('title: groupTitleFromMessage(text), content: groupContentFromMessage(text),') >= 0 && workspaceJs.indexOf("kind: msg.role === 'member' ? 'task' : 'note', scope: 'group:' + groupId,") >= 0)
check('task9 timeline/runs: messages and activeRun dedupe helpers, channel badge, synthesis statuses, terminal run fallback, status labels, needs_user openSession hub', src.indexOf('function groupRunHasMemberMessage(') >= 0 && src.indexOf('function groupRunHasSynthesisMessage(') >= 0 && src.indexOf('!isGroupSynthesisRoleName(m.roleName)') >= 0 && groupJs.indexOf('isGroupSynthesisRoleName(msg.roleName)') >= 0 && groupJs.indexOf("t('groupChannelIntranet')") >= 0 && groupJs.indexOf("t('groupIntegrationTag')") >= 0 && groupJs.indexOf("status === 'pending_approval'") >= 0 && groupJs.indexOf("status === 'needs_user'") >= 0 && groupJs.indexOf('props.onOpenHub(props.hubSessionId)') >= 0 && groupJs.indexOf("synth.status === 'done'") >= 0 && groupJs.indexOf("synth.status === 'failed'") >= 0 && workspaceJs.indexOf("latestRun.status === 'failed' || latestRun.status === 'cancelled' || latestRun.status === 'partial'") >= 0 && groupJs.indexOf('groupInjectedMemoriesBtn') >= 0 && workspaceJs.indexOf('memories: lookupValid ? lookup.list : null') >= 0 && groupJs.indexOf('groupMemoryScopeAllowed(m, group.id)') >= 0 && workspaceJs.indexOf('onLoadMemories: ensureLookupMemories') >= 0)
check('task9 error boundary/state handling: stale group error bar + retry, empty rooms, loading states, action error dismiss; local groupError fallbacks', workspaceJs.indexOf("t('groupRefreshFailed', { msg: props.error || t('groupLoadErrorGeneric') })") >= 0 && workspaceJs.indexOf('if (props.error) {') >= 0 && workspaceJs.indexOf('onClick: props.onRetry') >= 0 && workspaceJs.indexOf("t('groupMessageRenderFailed'") >= 0 && workspaceJs.indexOf("t('groupRunRenderFailed'") >= 0 && workspaceJs.indexOf("t('groupEmptyRoomTitle')") >= 0 && groupJs.indexOf("t('groupListError'") >= 0 && groupJs.indexOf("t('groupCreateError'") >= 0 && groupJs.indexOf("t('groupDistError'") >= 0 && groupJs.indexOf("t('groupMemoryError'") >= 0)
const gZhBlock = src.slice(src.indexOf('const zhNative = {'), src.indexOf('const enBase = {'))
const gEnBlock = src.slice(src.indexOf('const enBase = {'), src.indexOf('const en = Object.assign'))
const gGroupKeys = [...new Set([...src.matchAll(/'(group[A-Z][A-Za-z0-9]*)'/g)].map(function (m) { return m[1] }))]
check('task9 locale: every group* literal key exists in both zhNative and enBase (no key fallback), incl. helper-returned keys', gGroupKeys.length >= 170 && gGroupKeys.every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }), gGroupKeys.length + ' group keys')
check('task9 locale: groupEntry/groupMemory footer/errors/status/callMode keys present in both dictionaries; no leftover untranslated key-name fallback for group keys', ['groupEntry', 'groupMemoryFooter', 'groupLoadFailed', 'groupSendFailed', 'groupClaimUnavailable', 'groupCallModeAuto', 'groupStatusPendingApproval', 'groupDistributionTitle', 'groupMemoryKindDecision'].every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf(k + ':') >= 0 && gEnBlock.indexOf(k + ':') >= 0 }))
check('task9 shared styles: group CSS uses only existing tokens/accent vars (no new hex); classes defined; group has local --ec-gemini-accent brand override', /\.ec-group\{--ec-gemini-accent:var\(--dsw-alias-brand-primary\)\}/.test(css) && /\.ec-group-drawer\{/.test(css) && /\.ec-group-run-card\{/.test(css) && /\.ec-group-chip\{/.test(css) && /\.ec-group-memory-editor\{/.test(css) && !/#[0-9a-fA-F]{3,8}/.test(css.slice(css.indexOf('/* ==== v3 G2 group chat'), css.indexOf('`', css.indexOf('/* ==== v3 G2 group chat')))))

// --- v4 G4.0 About-you memory + preflight clarify-before-start (task-11) -----
const profileHelpersJs = src.slice(src.indexOf('function groupMemoryKindIsProfile('), src.indexOf('function getJsonSameOrigin('))
const composerPreflightJs = composerJs.slice(composerJs.indexOf('const manualOverrideOf = function ()'), composerJs.indexOf('const onKeyDown = function (e) {'))
const g4CssStart = css.indexOf('/* ==== v4 G4.0 About-you memory + preflight confirm ==== */')
const g4Css = g4CssStart >= 0 ? css.slice(g4CssStart) : ''
check('task11/v18 profile helpers: kinds/confidence/historical origin helpers kept; defensive preflight normalization removed; no legacy preflight result helper', src.indexOf("const GROUP_MEMORY_KINDS = ['task', 'fact', 'decision', 'preference', 'note', 'profile', 'habit', 'rule']") >= 0 && src.indexOf("const GROUP_PROFILE_KINDS = ['profile', 'habit', 'rule']") >= 0 && src.indexOf('function groupMemoryKindIsProfile(kind)') >= 0 && src.indexOf('function groupMemoryConfidence(memory)') >= 0 && src.indexOf('function groupMemoryOriginKey(origin)') >= 0 && src.indexOf('function groupPreflightResult(json)') === -1 && profileHelpersJs.indexOf('groupMemoryOriginPreflight') >= 0 && profileHelpersJs.indexOf('groupMemoryOriginBot') >= 0 && profileHelpersJs.indexOf("memory.confidence === 'inferred' ? 'inferred' : 'confirmed'") >= 0 && profileHelpersJs.indexOf("return 'groupMemoryOriginPreflight'") >= 0 && src.indexOf('return GROUP_PROFILE_KINDS.indexOf(kind) !== -1') >= 0 && src.indexOf('preflight') >= 0)
check('task11 About-you tab: mutually exclusive classification (global profile/habit/rule only), profile description + editor hint + kind options', memoryJs.indexOf("if (tab === 'profile') return m.scope === 'global' && groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf("if (tab === 'global') return m.scope === 'global' && !groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf("return m.scope === groupScope") >= 0 && memoryJs.indexOf('groupMemoryTabProfile') >= 0 && memoryJs.indexOf('groupMemoryProfileNote') >= 0 && memoryJs.indexOf('groupMemoryProfileEditorHint') >= 0 && memoryJs.indexOf('GROUP_MEMORY_KINDS.map(function (k)') >= 0 && memoryJs.indexOf("setTab('profile')") >= 0 && memoryJs.indexOf("setTab('group')") >= 0 && memoryJs.indexOf("setTab('global')") >= 0 && groupJs.indexOf('groupMemoryScopeLabel') >= 0)
check('task11 About-you new/edit scope rules: profile tab new defaults kind=profile/global; choosing profile/habit/rule auto-sets global; manually switchable later', memoryJs.indexOf('const fromProfile = tab === \'profile\'') >= 0 && memoryJs.indexOf("id: '', kind: fromProfile ? 'profile' : 'note', title: '', content: '', tagsText: '',") >= 0 && memoryJs.indexOf("scope: (fromProfile || !groupId) ? 'global' : groupScope, pinned: false, confidence: 'confirmed',") >= 0 && memoryJs.indexOf("if (groupMemoryKindIsProfile(kind)) patch.scope = 'global'") >= 0 && memoryJs.indexOf("onChange: function (e) { const v = e && e.target ? e.target.value : 'global'; patchEditor({ scope: v === 'global' ? 'global' : groupScope }) }") >= 0 && memoryJs.indexOf('scopeOptions = groupId') >= 0)
check('task11 About-you confidence badges: confirmed/inferred, old missing defaults confirmed, inferred has 确认 button', memoryJs.indexOf('const confidence = groupMemoryConfidence(m)') >= 0 && memoryJs.indexOf('const inferred = confidence === \'inferred\'') >= 0 && memoryJs.indexOf("className: 'ec-group-tag ec-group-tag--' + confidence") >= 0 && memoryJs.indexOf("t(inferred ? 'groupMemoryConfidenceInferred' : 'groupMemoryConfidenceConfirmed')") >= 0 && memoryJs.indexOf("inferred ? h('button', { type: 'button', className: 'ec-link ec-group-memory-confirm'") >= 0 && memoryJs.indexOf("workingId === 'confirm:' + m.id ? t('groupMemoryConfirming') : t('groupMemoryConfirm')") >= 0)
check('task11 Confirm uses ONLY {id, confidence:"confirmed"}; refresh list + snapshot callback; optimistic local flip; controlled failure keeps card', memoryJs.indexOf("const payload = { id: m.id, confidence: 'confirmed' }") >= 0 && memoryJs.indexOf('props.onSaveMemory(payload)') >= 0 && memoryJs.indexOf("setMemories(function (prev) { return (prev || []).map(function (x) { return x && x.id === m.id ? Object.assign({}, x, { confidence: 'confirmed' }) : x }) })") >= 0 && memoryJs.indexOf('reloadList(); changed()') >= 0 && memoryJs.indexOf("setNotice(t('groupMemoryConfirmed'))") >= 0 && memoryJs.indexOf("setWorkingId(''); setActionError(remoteErrorText(t, err, 'groupMemoryConfirmFailed'))") >= 0 && memoryJs.indexOf('window.confirm') === -1)
check('task11 Edit preserves confidence (omits confidence on existing; keeps inferred); new manual entries send confidence=confirmed; seed confirms; inferred edit hint', memoryJs.indexOf("if (!editor.id) payload.confidence = 'confirmed'") >= 0 && memoryJs.indexOf('if (editor.id) payload.id = editor.id') >= 0 && (memoryJs.match(/payload\.confidence/g) || []).length === 1 && memoryJs.indexOf('confidence: groupMemoryConfidence(m)') >= 0 && memoryJs.indexOf('editor.id && editor.confidence === \'inferred\'') >= 0 && memoryJs.indexOf('groupMemoryInferredEditHint') >= 0 && memoryJs.indexOf("pinned: false, confidence: 'confirmed',") >= 0)
check('task11 source display includes origin + group/member/channel + safe botId; no other-group leak/localStorage/codes/HTML in memory UI', memoryJs.indexOf('const originKey = groupMemoryOriginKey(source.origin)') >= 0 && memoryJs.indexOf('if (originKey) srcParts.push(t(originKey))') >= 0 && memoryJs.indexOf("if (typeof source.botId === 'string' && source.botId) srcParts.push('BOT ' + source.botId.slice(0, 40))") >= 0 && memoryJs.indexOf('verification_code') === -1 && memoryJs.indexOf('verificationCode') === -1 && memoryJs.indexOf('localStorage') === -1 && memoryJs.indexOf('sessionStorage') === -1 && memoryJs.indexOf('dangerouslySetInnerHTML') === -1 && memoryJs.indexOf('innerHTML') === -1 && memoryJs.indexOf('group:g-other') === -1)
  check('v18 Distribution legacy toggles removed: no clarifyBeforeStart/preflightExecutor/habitFeedback in form, payload or UI; other fields unchanged', distributionJs.indexOf('clarifyBeforeStart') === -1 && distributionJs.indexOf('preflightExecutor') === -1 && distributionJs.indexOf('habitFeedback') === -1 && distributionJs.indexOf('groupDistClarify') === -1 && distributionJs.indexOf('groupDistPreflight') === -1 && distributionJs.indexOf('groupDistHabit') === -1 && distributionJs.indexOf('intranetKeywords: intranetKeywords, members: members,') >= 0 && distributionJs.indexOf('hubSessionId:') === -1 && distributionJs.indexOf('cwd:') === -1)
check('v18 preflight endpoint/handler/wiring removed from client; workspace passes fillDraft instead of onPreflight/restore props', src.indexOf('GROUP_PREFLIGHT_URL') === -1 && src.indexOf('GROUP_PREFLIGHT_DISMISS_URL') === -1 && pageJs.indexOf('const preflightGroup = function') === -1 && pageJs.indexOf('onPreflight:') === -1 && workspaceJs.indexOf('onPreflight:') === -1 && workspaceJs.indexOf('pendingPreflight') === -1 && workspaceJs.indexOf('restoreTick') === -1 && workspaceJs.indexOf('fillDraft: composerFill') >= 0 && workspaceJs.indexOf('h(GroupComposer, {') >= 0)
check('v18 Composer single send flow: submit builds payload directly and ignores legacy clarification/preflightId; no preflight check before send', composerJs.indexOf('const runPreflight = function') === -1 && composerJs.indexOf('props.onPreflight') === -1 && composerJs.indexOf('group.clarifyBeforeStart') === -1 && composerJs.indexOf('buildSendPayload(text, gid, override)') >= 0 && composerJs.indexOf('const buildSendPayload = function (text, gid, override) {') >= 0 && composerJs.indexOf('clarification') === -1 && composerJs.indexOf('preflightId') === -1 && composerJs.indexOf('doSend(buildSendPayload(text, gid, override), text, gid, seq)') >= 0 && composerJs.indexOf('setDraftState(\'\')') >= 0)
check('v18 Composer dialog removed: no preflight modal/answer/option/direct-start UI or clarify state remains', composerJs.indexOf('ec-group-preflight') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf('clarifyError') === -1 && composerJs.indexOf('submitClarify') === -1 && composerJs.indexOf('cancelClarify') === -1 && composerJs.indexOf('groupPreflight') === -1 && composerJs.indexOf('clarifyDialog') === -1)
check('task11/v18 Composer failure path: controlled send error keeps draft; no dialog/retry/direct-from-error legacy paths; sendingRef and opLock reset on failure', composerPreflightJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerPreflightJs.indexOf('const retryPreflight = function ()') === -1 && composerPreflightJs.indexOf('const directFromError = function ()') === -1 && composerPreflightJs.indexOf('setClarifyError') === -1 && composerPreflightJs.indexOf('setPendingClarify') === -1 && composerPreflightJs.indexOf('setError(message)') === -1 && composerPreflightJs.indexOf('opLockRef.current = false') >= 0 && composerPreflightJs.indexOf('sendingRef.current = false') >= 0)
check('task11/v18 Composer guards: canSend only checks sending/overLimit/route; opLock+sendingRef; seq/group guards; reset/unmount invalidates; send disabled button present', composerJs.indexOf('const canSend = !!groupId && !sending && !overLimit && draft.trim().length > 0 && !routeErrorText && calledIds.length > 0') >= 0 && composerJs.indexOf('if (opLockRef.current || sendingRef.current) return') >= 0 && composerJs.indexOf('if (sendingRef.current) return') >= 0 && composerJs.indexOf('if (seqRef.current !== seq || groupRef.current !== gid) return') >= 0 && composerJs.indexOf('seqRef.current += 1') >= 0 && composerJs.indexOf('return function () {') >= 0 && composerJs.indexOf('opLockRef.current = false') >= 0 && composerJs.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && composerJs.indexOf('onClick: submit') >= 0)
check('v18 Composer cleanup: no preflight warning/hint/error state or rendering; only controlled send error; no HTML injection', composerJs.indexOf('preflightWarning') === -1 && composerJs.indexOf('preflightHintNotice') === -1 && composerJs.indexOf('preflightError') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf("className: 'ec-composer-error', role: 'alert'") >= 0 && composerJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerJs.indexOf('dangerouslySetInnerHTML') === -1 && composerJs.indexOf('innerHTML') === -1 && composerJs.indexOf('err.stack') === -1)
check('v8 Host hiddenSessionIds includes clarify + hub; client also collects lazy group refs and excludes all from the unified room list', pageJs.indexOf('if (groupState.group && groupState.group.clarifySessionId) addGroupHubId(groupState.group.clarifySessionId)') >= 0 && pageJs.indexOf('if (groupState.group && groupState.group.hubSessionId) addGroupHubId(groupState.group.hubSessionId)') >= 0 && pageJs.indexOf('if (list[i] && list[i].clarifySessionId) addGroupHubId(list[i].clarifySessionId)') >= 0 && pageJs.indexOf('if (list[i] && list[i].hubSessionId) addGroupHubId(list[i].hubSessionId)') >= 0 && pageJs.indexOf('const hiddenSet = new Set(hidden)') >= 0 && pageJs.indexOf('if (hubs && hubs.size && hubs.has(s.id)) return false') >= 0 && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0)
const g4LocaleKeys = ['groupMemoryTabProfile', 'groupMemoryProfileNote', 'groupMemoryProfileEditorHint', 'groupMemoryInferredEditHint', 'groupMemoryConfidenceConfirmed', 'groupMemoryConfidenceInferred', 'groupMemoryConfirm', 'groupMemoryConfirming', 'groupMemoryConfirmed', 'groupMemoryConfirmFailed', 'groupMemoryKindProfile', 'groupMemoryKindHabit', 'groupMemoryKindRule', 'groupMemoryOriginManual', 'groupMemoryOriginAuto', 'groupMemoryOriginPreflight', 'groupMemoryOriginBot', 'groupMemoryPinnedEditor', 'groupMemoryPinnedHint', 'groupMemorySkillTemplate', 'groupMemorySkillTemplateHint', 'groupHandoffSuggestion', 'groupHandoffBadge', 'groupHandoffReport', 'groupHandoffGo', 'groupHandoffSending', 'groupHandoffFill', 'groupHandoffRunningHint', 'groupHandoffFailed']
check('task11/v18 locale: About-you/confidence/confirm + pinned/skill/handoff keys exist in zhNative and enBase; no preflight/habit dist keys remain', gGroupKeys.length >= 210 && g4LocaleKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && ['groupDistClarifyBeforeStart', 'groupDistClarifyHint', 'groupDistPreflightExecutor', 'groupDistPreflightExecutorHint', 'groupDistHabitFeedback', 'groupDistHabitFeedbackHint', 'groupPreflightTitle', 'groupInboxTypePreflight'].every(function (k) { return gGroupKeys.indexOf(k) === -1 }), gGroupKeys.length + ' group keys')
check('task11 CSS: G4 memory classes + v18 handoff/skill/pinned classes have rules; no preflight modal CSS remains; real theme tokens (no hex in block)', g4Css.length > 0 && g4Css.indexOf('.ec-group-preflight-') === -1 && /\.ec-group-memory-confirm\{/.test(g4Css) && /\.ec-group-memory-profile-note\{/.test(g4Css) && /\.ec-group-memory-profile-editor-hint\{/.test(g4Css) && /\.ec-group-tag--confirmed\{/.test(g4Css) && /\.ec-group-tag--inferred\{/.test(g4Css) && /\.ec-group-memory-skill-template\{/.test(g4Css) && /\.ec-group-memory-pinned-hint\{/.test(g4Css) && /\.ec-group-handoff-card\{/.test(g4Css) && !/#[0-9a-fA-F]{3,8}/.test(g4Css) && g4Css.indexOf('var(--dsw-alias-') >= 0 && workspaceJs.indexOf("key: 'group-composer-boundary'") >= 0 && groupJs.indexOf('groupPreflightError') === -1)
check('task11 security/ownership: no codes/keys stored or rendered by About-you; no HTML injection; composer sends exact clean payload shape without legacy clarification/preflight fields', !/verification_code|verificationCode|localStorage|sessionStorage|writeLocal/.test(composerJs) && !/dangerouslySetInnerHTML|innerHTML\s*=/.test(composerJs) && !/err\.stack/.test(composerPreflightJs) && composerPreflightJs.indexOf('const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }') >= 0 && composerPreflightJs.indexOf("if (override) payload.override = { members: override.members.slice(), deepseekChannel: override.deepseekChannel }") >= 0 && composerPreflightJs.indexOf('clarification') === -1 && composerPreflightJs.indexOf('preflightId') === -1)

// --- v4 G4.1 work/casual toneMode + group-scoped About-you visibility -------
const toneJs = src.slice(src.indexOf('const switchTone = function (target)'), src.indexOf('const openRemember = function (msg)'))
const g41CssStart = css.indexOf('/* ==== v4 G4.1 work / casual tone mode ==== */')
const g41Css = g41CssStart >= 0 ? css.slice(g41CssStart) : ''
check('task13 tone mode helper/constants: only work/casual accepted, missing/unknown default to work', src.indexOf("const GROUP_TONE_MODES = ['work', 'casual']") >= 0 && src.indexOf('function groupToneModeOf(group) {') >= 0 && src.indexOf("return group && group.toneMode === 'casual' ? 'casual' : 'work'") >= 0)
check('task13 topbar renders visible 工作/闲聊 segment: role=group, aria-label/aria-busy/title hint, active class + aria-pressed, per-button aria-label, disabled while switching, click -> switchTone', workspaceJs.indexOf("className: 'ec-group-tone', role: 'group'") >= 0 && workspaceJs.indexOf("'aria-label': toneSwitching ? t('groupToneSwitching') : t('groupToneAria')") >= 0 && workspaceJs.indexOf("'aria-busy': toneSwitching, title: t('groupToneHint')") >= 0 && workspaceJs.indexOf('GROUP_TONE_MODES.map(function (mode) {') >= 0 && workspaceJs.indexOf("className: 'ec-group-tone-btn' + (active ? ' ec-group-tone-btn--active' : '')") >= 0 && workspaceJs.indexOf("'aria-pressed': active") >= 0 && workspaceJs.indexOf("'aria-label': t(mode === 'casual' ? 'groupToneSwitchCasual' : 'groupToneSwitchWork')") >= 0 && workspaceJs.indexOf('title: t(\'groupToneHint\')') >= 0 && workspaceJs.indexOf('disabled: toneSwitching') >= 0 && workspaceJs.indexOf('onClick: function () { switchTone(mode) }') >= 0 && workspaceJs.indexOf('toneSwitching ? h(Spinner, { small: true }) : null') >= 0 && workspaceJs.indexOf('h(\'div\', { className: \'ec-chat-actions\' }') >= 0)
check('task13 tone mode state derives from override/prop default work; successful switch bridge clears on matching snapshot; reset/unmount increments tone seq/clears locks/state', workspaceJs.indexOf('const toneMode = toneOverride || groupToneModeOf(group)') >= 0 && workspaceJs.indexOf('const toneSwitchingPair = useState(false)') >= 0 && workspaceJs.indexOf('const toneOverridePair = useState(\'\')') >= 0 && workspaceJs.indexOf('const toneSeqRef = useRef(0)') >= 0 && workspaceJs.indexOf('const toneLockRef = useRef(false)') >= 0 && workspaceJs.indexOf('const toneGidRef = useRef(groupId)') >= 0 && workspaceJs.indexOf('if (groupToneModeOf(group) === toneOverride) setToneOverride(\'\')') >= 0 && (workspaceJs.match(/toneSeqRef\.current \+= 1/g) || []).length >= 2 && workspaceJs.indexOf('setToneSwitching(false)') >= 0 && workspaceJs.indexOf('setToneOverride(\'\')') >= 0 && workspaceJs.indexOf('setToneError(\'\')') >= 0 && workspaceJs.indexOf('setToneNotice(\'\')') >= 0 && workspaceJs.indexOf("}, [group && group.toneMode, toneOverride])") >= 0)
check('task13 switchTone: same-mode no-op, enum validation, lock/in-flight dedupe, sends ONLY {group_id,toneMode}, seq/group guards on both success/failure', toneJs.indexOf('if (GROUP_TONE_MODES.indexOf(target) === -1) return') >= 0 && toneJs.indexOf('if (toneMode === target) return') >= 0 && toneJs.indexOf('if (toneLockRef.current || toneSwitching) return') >= 0 && toneJs.indexOf('const seq = toneSeqRef.current') >= 0 && toneJs.indexOf('toneLockRef.current = true') >= 0 && toneJs.indexOf('props.onUpdateGroup({ group_id: gid, toneMode: target })') >= 0 && toneJs.indexOf('group_id: gid, toneMode: target') >= 0 && !/props\.onUpdateGroup\(\{[^}]*clarifyBeforeStart/.test(toneJs) && (toneJs.match(/if \(toneSeqRef\.current !== seq \|\| toneGidRef\.current !== gid\) return/g) || []).length >= 2 && toneJs.indexOf('setToneOverride(target)') >= 0 && toneJs.indexOf("setToneNotice(t(target === 'casual' ? 'groupToneSwitchedCasual' : 'groupToneSwitchedWork'))") >= 0 && /setToneSwitching\(false\)\s*\n\s*setToneOverride\(target\)/.test(toneJs) && /setToneSwitching\(false\)\s*\n\s*\/\/ Keep the old active mode[\s\S]{0,120}setToneError\(remoteErrorText\(t, err, 'groupToneSwitchFailed'\)\)/.test(toneJs))
check('task13 tone success/failure notices & controlled errors: room status/alert bars, dismiss, failure leaves prior override/active intact', workspaceJs.indexOf("if (toneError) {") >= 0 && workspaceJs.indexOf("key: 'tone-err', className: 'ec-errorbar', role: 'alert'") >= 0 && workspaceJs.indexOf("if (toneNotice) {") >= 0 && workspaceJs.indexOf("key: 'tone-notice', className: 'ec-handoff-note', role: 'status'") >= 0 && toneJs.indexOf('setToneError(remoteErrorText(t, err, \'groupToneSwitchFailed\'))') >= 0 && !/catch[\s\S]{0,200}setToneSwitching\(false\)[\s\S]{0,120}setToneOverride/.test(toneJs.slice(toneJs.indexOf('}, function (err) {'))) && toneJs.indexOf('setToneSwitching(true)') >= 0 && toneJs.indexOf("setToneError(''); setToneNotice('')") >= 0)
check('task13 page group update helper includes selected room anchor; page reloads snapshot; topbar only uses this handler', pageJs.indexOf('const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId') >= 0 && pageJs.indexOf('return postJsonRemote(url, payload).then(function (json) {') >= 0 && pageJs.indexOf('reloadGroups()') >= 0 && pageJs.indexOf('onUpdateGroup: updateGroupSettings') >= 0 && pageJs.indexOf('onUpdateGroup: preflightGroup') === -1 && toneJs.indexOf('clarifyBeforeStart') === -1)
check('task13 distribution save never sends/overwrites toneMode; resetDefaults wrapper mirrors returned toneMode (or work) to topbar immediately', distributionJs.indexOf('toneMode') === -1 && workspaceJs.indexOf('const saveDistribution = function (payload) {') >= 0 && workspaceJs.indexOf('if (payload && payload.resetDefaults) {') >= 0 && workspaceJs.indexOf('const updatedGroup = updated && updated.group && typeof updated.group === \'object\' ? updated.group : updated') >= 0 && workspaceJs.indexOf('setToneOverride(groupToneModeOf(updatedGroup))') >= 0 && workspaceJs.indexOf('onSave: saveDistribution') >= 0 && workspaceJs.indexOf('onSave: props.onUpdateGroup') === -1)
check('task13 Composer slim single-line bar: tone/tip/effort rows removed from composer render; tone control stays in workspace topbar; no persona prompt text', composerJs.indexOf('const displayToneMode = (props.toneMode === \'casual\' || props.toneMode === \'work\') ? props.toneMode : groupToneModeOf(group)') >= 0 && composerJs.indexOf("className: 'ec-group-preview'") >= 0 && composerJs.indexOf("className: 'ec-group-composer-top'") === -1 && composerJs.indexOf("className: 'ec-group-tone-composer'") === -1 && composerJs.indexOf("className: 'ec-group-effort-preview'") === -1 && workspaceJs.indexOf('toneMode: toneMode') >= 0 && workspaceJs.indexOf('groupToneHint') >= 0 && !/systemPrompt|persona|HAQIMI|DAFEIYU/.test(composerJs + workspaceJs))
check('task13 About-you visibility fix: 本群 shows ALL current-group kinds (including group-scoped profile/habit/rule); 全局 excludes About-you kinds; 关于你 stays global-only; tabs mutually exclusive; other groups excluded by allowed filter', memoryJs.indexOf("if (tab === 'profile') return m.scope === 'global' && groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf("if (tab === 'global') return m.scope === 'global' && !groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf('return m.scope === groupScope') >= 0 && memoryJs.indexOf('return m.scope === groupScope && !groupMemoryKindIsProfile') === -1 && memoryJs.indexOf('const allowed = memories.filter(function (m) { return m && groupMemoryScopeAllowed(m, groupId) })') >= 0 && memoryJs.indexOf("if (tab === 'profile') return m.scope === 'global' && groupMemoryKindIsProfile(m.kind)") >= 0 && memoryJs.indexOf('const confidence = groupMemoryConfidence(m)') >= 0 && memoryJs.indexOf("inferred ? h('button', { type: 'button', className: 'ec-link ec-group-memory-confirm'") >= 0 && memoryJs.indexOf('inferred ? h(') >= 0 && memoryJs.indexOf("if (groupMemoryKindIsProfile(kind)) patch.scope = 'global'") >= 0)
check('task13 group-scoped About-you cards keep confidence/confirm/source/edit/pin/delete/search rendering (not gated on tab); confirm still only id+confidence; editor can switch scope back to current group', memoryJs.indexOf('const confidence = groupMemoryConfidence(m)') >= 0 && memoryJs.indexOf('const payload = { id: m.id, confidence: \'confirmed\' }') >= 0 && memoryJs.indexOf('const q = search.trim().toLowerCase()') >= 0 && memoryJs.indexOf("onChange: function (e) { const v = e && e.target ? e.target.value : 'global'; patchEditor({ scope: v === 'global' ? 'global' : groupScope }) }") >= 0 && memoryJs.indexOf('m.scope === \'global\' ? \'global\' : groupScope') >= 0 && memoryJs.indexOf('const allowed = memories.filter') >= 0 && memoryJs.indexOf('if (tab === \'profile\')') >= 0)
const g41ToneKeys = ['groupToneAria', 'groupToneWork', 'groupToneCasual', 'groupToneSwitchWork', 'groupToneSwitchCasual', 'groupToneHint', 'groupToneSwitching', 'groupToneSwitchedWork', 'groupToneSwitchedCasual', 'groupToneSwitchFailed']
check('task13 locale: all tone keys in zhNative and enBase; group literal keys complete (no key fallback)', g41ToneKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && gGroupKeys.length >= 225, gGroupKeys.length + ' group keys')
check('task13 G4.1 CSS: tone segment/button/active/disabled/composer hint + mobile actions wrap; real tokens, no hex in new block', /\.ec-group-tone\{/.test(g41Css) && /\.ec-group-tone-btn\{/.test(g41Css) && /\.ec-group-tone-btn--active\{/.test(g41Css) && /\.ec-group-tone-btn:disabled\{/.test(g41Css) && /\.ec-group-tone-composer\{/.test(g41Css) && /@container ec \(max-width: 599px\)\{\.ec-group \.ec-chat-actions\{flex:1 1 100%;justify-content:flex-start\}\}/.test(g41Css) && g41Css.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(g41Css))
  check('task13 persona privacy: built-in persona prompt bodies and characteristic phrases stay server-side (Phase C UI only edits/renders cards fetched at runtime)', !/你是AI们的 DeepSeek 成员|你是AI们的 Gemini 成员|嘴硬心软|本鱼|鱼粮|角色扮演口癖|重女味|括号舞台|轻快自然|DAFEIYU|HAQIMI/.test(src) && src.indexOf("groupToneHint: '工作模式：输出干净可直接交付；闲聊模式：大肥鱼/哈基米轻松聊天，正式产出仍自动切回专业口吻'") >= 0 && src.indexOf('PERSONA_LIST_URL') >= 0 && src.indexOf('systemPrompt') >= 0)
check('task13 safety/boundary: tone code uses no localStorage/sessionStorage/HTML injection/console.log/DBG; existing GroupWorkspace boundary covers tone control in topbar/room', !/localStorage|sessionStorage|dangerouslySetInnerHTML|innerHTML\s*=|console\.log|DBG-/.test(toneJs + composerJs) && pageJs.indexOf("key: 'group-workspace'") >= 0 && pageJs.indexOf('renderFallback: groupFallback') >= 0 && workspaceJs.indexOf('className: \'ec-chat-head ec-shell-bar ec-group-bar\'') >= 0 && workspaceJs.indexOf('h(\'div\', { key: \'stream-wrap\', className: \'ec-remote-stream-wrap\' }, stream, jump)') >= 0)

// --- v4 G4.2 automatic effort policy (task-15) ------------------------------
const effortConstLine = src.slice(src.indexOf('const GROUP_EFFORT_COMPLEX_KEYWORDS ='), src.indexOf('\n', src.indexOf('const GROUP_EFFORT_COMPLEX_KEYWORDS =')))
const effortHelpersJs = src.slice(src.indexOf('function groupEffortStripQuoted('), src.indexOf('function getJsonSameOrigin('))
const memberRunJs = src.slice(src.indexOf('function GroupMemberRunCard('), src.indexOf('function GroupRunCard('))
const runCardJs = src.slice(src.indexOf('function GroupRunCard('), src.indexOf('function GroupMessageActions('))
const messageItemJs = src.slice(src.indexOf('function GroupMessageItem('), src.indexOf('function GroupComposer('))
const g42CssStart = css.indexOf('/* ==== v4 G4.2 automatic effort policy ==== */')
const g42Css = g42CssStart >= 0 ? css.slice(g42CssStart) : ''
check('task15 effort keywords: exact conservative Chinese+English whitelist (no bare code/design/help/scheme/plan); quote stripping covers all 5 quote forms; length+synthesis+report rules present, called>=2 alone is NOT a reason; manual override rules present', ['架构', '重构', '调试', '排障', '根因', '疑难', '多步', '长程', '审计', '安全评估', '并发', '性能', '迁移', '跨文件', '多文件', '完整实现', '完整方案', '详细设计', '方案设计', '评审', '测试', '排查', '优化', '部署', '复杂', '深入', '详细', '全面', 'architect', 'refactor', 'debug', 'troubleshoot', 'root cause', 'audit', 'security', 'concurren', 'performance', 'migrat', 'cross-file', 'multi-file', 'review', 'test', 'optimi', 'deploy', 'complex', 'detailed', 'comprehensive'].every(function (k) { return effortConstLine.indexOf("'" + k + "'") >= 0 }) && !/'code'|'design'|'help'|'scheme'|'plan'/.test(effortConstLine) && effortHelpersJs.indexOf('「[^」]*」') >= 0 && effortHelpersJs.indexOf('『[^』]*』') >= 0 && effortHelpersJs.indexOf('“[^”]*”') >= 0 && effortHelpersJs.indexOf('"[^"]*"') >= 0 && effortHelpersJs.indexOf('\'[^\']*\'') >= 0 && effortHelpersJs.indexOf('const stripped = groupEffortStripQuoted(rawText)') >= 0 && effortHelpersJs.indexOf('groupEffortKeywordHits(stripped.toLowerCase())') >= 0 && effortHelpersJs.indexOf("rawText.replace(/\\s+/g, '').length") >= 0 && effortHelpersJs.indexOf('if (compactLen >= 180) reasonDetails.push') >= 0 && effortHelpersJs.indexOf('if (calledCount >= 2) reasonDetails.push') === -1 && effortHelpersJs.indexOf('if (synthesisExpected) reasonDetails.push({ type: \'synthesis\' })') >= 0 && effortHelpersJs.indexOf('const explicitSynth = opts.synthesisExpected === true') >= 0 && effortHelpersJs.indexOf('const synthesisExpected = explicitSynth || (g.synthesis === true && calledCount >= 2)') >= 0 && effortHelpersJs.indexOf("const override = opts.override && groupIsPlainObject(opts.override) ? opts.override : undefined") >= 0)
check('task15 effort mapping preview: auto on -> DeepSeek low/high + Gemini medium/high + synthesis high; auto off -> all null + intranet uncontrolled; no preflight effort field; members respect intranet/auto-off; never returns max/xhigh', effortHelpersJs.indexOf('const deepseek = autoEffort ? (level === \'high\' ? \'high\' : \'low\') : null') >= 0 && effortHelpersJs.indexOf('const gemini = autoEffort ? (level === \'high\' ? \'high\' : \'medium\') : null') >= 0 && effortHelpersJs.indexOf('const preflight =') === -1 && effortHelpersJs.indexOf("const synthesis = autoEffort ? 'high' : null") >= 0 && effortHelpersJs.indexOf("const intranet = 'uncontrolled'") >= 0 && effortHelpersJs.indexOf("if (channel === 'intranet' || (provider === 'deepseek' && channel === 'intranet')) effort = 'uncontrolled'") >= 0 && effortHelpersJs.indexOf("else if (!autoEffort) effort = ''") >= 0 && effortHelpersJs.indexOf('function groupEffortForMember(member, meta, plan) {') >= 0 && effortHelpersJs.indexOf("if (plan.autoEffort === false) return 'inherit'") >= 0 && effortHelpersJs.indexOf("if (channel === 'intranet' || (member && member.effort === 'uncontrolled')) return 'uncontrolled'") >= 0 && effortHelpersJs.indexOf('function groupEffortSynthesisValue(synth, plan) {') >= 0 && effortHelpersJs.indexOf('return \'high\'') >= 0 && effortHelpersJs.indexOf('xhigh') === -1 && effortHelpersJs.indexOf("'max'") === -1 && effortHelpersJs.indexOf('"max"') === -1)
  check('task15 Distribution autoEffort: slim default ON, payload bool, reset fallback true, mode select+hint exact; no legacy habit/clarify/preflight fields, still no toneMode/hub/cwd/name in payload', distributionJs.indexOf('autoEffort: g.autoEffort !== false,') >= 0 && distributionJs.indexOf('autoEffort: src.autoEffort === true,') >= 0 && distributionJs.indexOf("autoMemory: true, geminiAppFallback: true, voiceCleanup: true, autoEffort: true, approval: 'local', memberTimeoutSec: null,") >= 0 && distributionJs.indexOf('value: form.effortMode') >= 0 && distributionJs.indexOf("patchForm({ effortMode: e.target.value, autoEffort: e.target.value !== 'off' })") >= 0 && distributionJs.indexOf("t('groupDistAutoEffort')") >= 0 && distributionJs.indexOf("t('groupDistAutoEffortHint', {") >= 0 && src.indexOf("groupDistAutoEffortHint: '{normal} · {complex}，不自动开 max/xhigh'") >= 0 && distributionJs.indexOf('habitFeedback') === -1 && distributionJs.indexOf('clarifyBeforeStart') === -1 && distributionJs.indexOf('preflightExecutor') === -1 && distributionJs.indexOf('toneMode') === -1 && distributionJs.indexOf('hubSessionId:') === -1 && distributionJs.indexOf('cwd:') === -1)
check('task15 Composer slim bar: effort preview row is no longer rendered; helper calls remain local-only; no max/xhigh UI tokens', composerJs.indexOf('const effortOverride = manual && validManualMembers.length ? { members: validManualMembers.slice(), deepseekChannel: manualDsChannel } : undefined') >= 0 && composerJs.indexOf('const effortPreview = groupEffortPreview(group, draft, { override: effortOverride, called: calledIds })') >= 0 && composerJs.indexOf("className: 'ec-group-effort-preview'") === -1 && composerJs.indexOf('groupEffortPreviewHeadline(t, effortPreview)') === -1 && composerJs.indexOf("t('groupEffortReasonsLine', { text: effortReasonText })") === -1 && composerJs.indexOf("'xhigh'") === -1 && composerJs.indexOf('"max"') === -1 && composerJs.indexOf("className: 'ec-group-preview'") >= 0 && composerJs.indexOf("h('span', { className: 'ec-group-preview-label' }, t('groupPreviewLabel'))") >= 0)
check('task15 run/member/synthesis effort UI: summary near routeReason + reasons, member badges from member.effort/plan fallback, intranet default, synthesis high/high flag, warnings when applied=false or effortWarning (fixed controlled short text + safe title)', runCardJs.indexOf('const effortPlan = groupEffortPlanForRun(run)') >= 0 && runCardJs.indexOf("className: 'ec-group-effort-summary'") >= 0 && runCardJs.indexOf('groupEffortPlanText(t, effortPlan, run.members') >= 0 && runCardJs.indexOf("t('groupEffortReasonsLine', { text: effortPlan.reasons.join('；') })") >= 0 && runCardJs.indexOf('effortPlan: effortPlan') >= 0 && runCardJs.indexOf('groupEffortSynthesisBadgeText(t, synthEffortValue)') >= 0 && runCardJs.indexOf('synthEffortWarned') >= 0 && runCardJs.indexOf('groupEffortWarningShort') >= 0 && memberRunJs.indexOf('const effortPlan = props.effortPlan || groupEffortPlanForRun(props.run)') >= 0 && memberRunJs.indexOf('const effortValue = groupEffortForMember(member, meta, effortPlan)') >= 0 && memberRunJs.indexOf('const effortBadge = groupEffortMemberBadgeText(t, meta.displayName || memberId, channel, effortValue)') >= 0 && memberRunJs.indexOf("member.effortApplied === false || (typeof member.effortWarning === 'string' && member.effortWarning.trim().length > 0)") >= 0 && memberRunJs.indexOf("className: 'ec-note ec-group-effort-warning'") >= 0 && memberRunJs.indexOf('groupEffortWarningTitle(member.effortWarning)') >= 0 && runCardJs.indexOf('ec-group-effort-warning') >= 0 && runCardJs.indexOf('xhigh') === -1 && memberRunJs.indexOf('xhigh') === -1)
check('task15 historical messages: lookup by message.runId in group.runs/activeRun; only effortPlan runs get member/synthesis badges; old run no plan -> no tag/warning; intranet uncontrolled; auto off inherit', messageItemJs.indexOf('if (msg.runId) {') >= 0 && messageItemJs.indexOf('msgRun = groupRuns.find(function (r) { return r && r.id === msg.runId }) || null') >= 0 && messageItemJs.indexOf('groupEffortPlanForRun(msgRun)') >= 0 && messageItemJs.indexOf('groupEffortSynthesisBadgeText(t, groupEffortSynthesisValue(synthObj, msgEffortPlan))') >= 0 && messageItemJs.indexOf('groupEffortForMember({ memberId: msg.memberId, channel: msg.channel, effort: runMember ? runMember.effort : undefined }, provMeta, msgEffortPlan)') >= 0 && messageItemJs.indexOf('groupEffortMemberBadgeText(t, displayName, msg.channel, effVal)') >= 0 && messageItemJs.indexOf('effortBadge ? h(\'span\', { className: \'ec-group-tag ec-group-effort-tag\' }, effortBadge) : null') >= 0 && messageItemJs.indexOf('effortWarned ? h(\'div\', { className: \'ec-note ec-group-effort-warning\'') >= 0 && messageItemJs.indexOf('effortWarnTitle = groupEffortWarningTitle(runMember.effortWarning)') >= 0 && messageItemJs.indexOf('if (msgEffortPlan) {') >= 0 && messageItemJs.indexOf('xhigh') === -1)
check('task15 tone/autoEffort separation: topbar tone payload only group_id+toneMode (no autoEffort); distribution payload never toneMode; autoEffort reset uses Host response; no cross-overwrites', toneJs.indexOf('props.onUpdateGroup({ group_id: gid, toneMode: target })') >= 0 && toneJs.indexOf('autoEffort') === -1 && toneJs.indexOf('clarifyBeforeStart') === -1 && distributionJs.indexOf('toneMode') === -1 && pageJs.indexOf('const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId') >= 0 && workspaceJs.indexOf('const saveDistribution = function (payload) {') >= 0 && workspaceJs.indexOf('onSave: saveDistribution') >= 0 && workspaceJs.indexOf('autoEffort: true') === -1)
check('sticky effort mode and lock endpoint wired to settings, previews and member cards', src.includes('/agy-panel/api/group/effort-lock') && distributionJs.includes("value: 'per-turn'") && distributionJs.includes("changeLock('*', null)") && src.includes('member.effortSticky') && src.includes('effortPreview.members.filter(m => m.sticky)'))
const g42EffortKeys = ['groupEffortSticky', 'groupEffortPerTurn', 'groupEffortDisabled', 'groupEffortReused', 'groupEffortAuto', 'groupEffortManual', 'groupEffortClear', 'groupEffortInstant', 'groupDistAutoEffort', 'groupDistAutoEffortHint', 'groupEffortPlanNormal', 'groupEffortPlanComplex', 'groupEffortPlanOff', 'groupEffortPreviewNormal', 'groupEffortPreviewComplex', 'groupEffortPreviewOff', 'groupEffortInherit', 'groupEffortUncontrolled', 'groupEffortIntranetDefault', 'groupEffortIntranetChannel', 'groupEffortSynthesis', 'groupEffortWarningShort', 'groupEffortReasonsLine', 'groupEffortReasonKeywords', 'groupEffortReasonLong', 'groupEffortReasonMulti', 'groupEffortReasonSynthesis']
check('task15 locale: all effort/autoEffort keys exist in zhNative and enBase; no key fallback (group literal count grown)', g42EffortKeys.every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && gGroupKeys.length >= 245, gGroupKeys.length + ' group keys')
check('task15 CSS: effort preview/tag/summary/reasons/warning classes have rules; real tokens, no hex in G4.2 block', /\.ec-group-effort-preview\{/.test(g42Css) && /\.ec-group-effort-preview-label\{/.test(g42Css) && /\.ec-group-effort-tag\{/.test(g42Css) && /\.ec-group-effort-summary\{/.test(g42Css) && /\.ec-group-effort-reasons\{/.test(g42Css) && /\.ec-group-effort-warning\{/.test(g42Css) && g42Css.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(g42Css))
check('task15 safety: no persona/system prompt or raw max/xhigh UI tokens; no dangerouslySetInnerHTML/storage/console/DBG in effort code; warning title sanitized/truncated', !/systemPrompt|HAQIMI|DAFEIYU|persona|嘴硬心软|本鱼|鱼粮/.test(effortHelpersJs + composerJs + runCardJs + memberRunJs + messageItemJs) && !/dangerouslySetInnerHTML|innerHTML\s*=|localStorage|sessionStorage|console\.log|DBG-/.test(effortHelpersJs + composerJs + runCardJs + memberRunJs + messageItemJs) && effortHelpersJs.indexOf('function groupEffortWarningTitle(warning) {') >= 0 && effortHelpersJs.indexOf("String(warning).replace(/\\s+/g, ' ').trim().slice(0, 200)") >= 0 && effortHelpersJs.indexOf("'xhigh'") === -1 && effortHelpersJs.indexOf("'max'") === -1)

// --- v7 P0: memory exposure/slot UI + unified "等你决定" inbox --------------
const v7MemUiJs = src.slice(src.indexOf('function GroupMemoryDrawerInner('), src.indexOf('function GroupMemoryDrawer('))
const v7InboxJs = src.slice(src.indexOf('function PendingInboxBar('), src.indexOf('function buildRows('))
const v7InboxCssStart = css.indexOf('/* ==== v7 P0 unified inbox + memory exposure ==== */')
const v7Css = v7InboxCssStart >= 0 ? css.slice(v7InboxCssStart) : ''
const v7ComposerRestore = composerJs.slice(composerJs.indexOf('// v7 P0: restore a Host-memory pending preflight'), composerJs.indexOf('const allModelMembers = groupModelMembers(group)'))
check('v7 memory UI: exposure/slot helpers, card badges (仅自己可见/可进群聊/槽位), editor slot input + allow-in-groups switch + hints',
  src.indexOf('function groupMemoryExposureOf(memory)') >= 0 && src.indexOf('function groupMemorySlotOf(memory)') >= 0
  && src.indexOf('function groupMemoryExposureLabel(t, memory)') >= 0
  && v7MemUiJs.indexOf("t(exposure === 'block' ? 'groupMemoryExposureBlock' : 'groupMemoryExposureAllow')") >= 0
  && v7MemUiJs.indexOf("'ec-group-tag ' + (exposure === 'block' ? 'ec-group-tag--blocked' : 'ec-group-tag--exposed')") >= 0
  && v7MemUiJs.indexOf("slotVal ? h('span', { className: 'ec-group-tag' }, t('groupMemorySlotTag', { slot: slotVal })) : null") >= 0
  && v7MemUiJs.indexOf("value: editor.slot || '', maxLength: 64") >= 0 && v7MemUiJs.indexOf("placeholder: t('groupMemorySlotPlaceholder')") >= 0
  && v7MemUiJs.indexOf("checked: editor.groupExposure !== 'block'") >= 0 && v7MemUiJs.indexOf("exposureDirty: true") >= 0
  && v7MemUiJs.indexOf("t('groupMemoryExposureLabel')") >= 0 && v7MemUiJs.indexOf("t('groupMemoryExposureHint')") >= 0
  && v7MemUiJs.indexOf("slot: groupMemorySlotOf(m),") >= 0 && v7MemUiJs.indexOf("groupExposure: groupMemoryExposureOf(m),") >= 0)
check('v7 memory UI: explicit-only exposure payload, normalized+locally validated slot, blocked-save notice, delete hint + honest toast',
  v7MemUiJs.indexOf("if (editor.exposureDirty === true) payload.groupExposure = editor.groupExposure === 'block' ? 'block' : 'allow'") >= 0
  && v7MemUiJs.indexOf("const slot = String(editor.slot || '').trim().toLowerCase().replace(/\\s+/g, '-')") >= 0
  && v7MemUiJs.indexOf("if (!localError && slot && !/^[a-z0-9][a-z0-9_.-]{0,63}$/.test(slot)) localError = t('groupMemorySlotInvalid')") >= 0
  && v7MemUiJs.indexOf("if (slot) payload.slot = slot") >= 0 && v7MemUiJs.indexOf("else if (editor.id) payload.slot = ''") >= 0
  && v7MemUiJs.indexOf("const blockedSaved = !!(saved && saved.groupExposure === 'block')") >= 0
  && v7MemUiJs.indexOf("setNotice(t(blockedSaved ? 'groupMemorySavedBlocked' : 'groupMemorySaved'))") >= 0
  && v7MemUiJs.indexOf("title: t('groupMemoryDeleteHint')") >= 0 && v7MemUiJs.indexOf("setNotice(t('groupMemoryDeleted'))") >= 0
  && src.indexOf("groupMemoryDeleted: '记忆已删除。长期记忆和后续召回中不再包含；历史聊天消息仍保留。'") >= 0
  && src.indexOf("groupMemoryDeleteHint: '彻底忘掉这条长期记忆：删除同槽位旧版本与后续召回；历史聊天记录中的原消息仍保留。'") >= 0)
check('v7 inbox: endpoints + 4s visible / 30s hidden polling (never 1s), GET same-origin, visibility refresh, bar rendered for employee + group modes',
  /const INBOX_URL = '\/agy-panel\/api\/inbox'/.test(src) && /const INBOX_POLL_MS = 4000/.test(src) && /const INBOX_HIDDEN_POLL_MS = 30000/.test(src)
  && pageJs.indexOf('getJsonSameOrigin(INBOX_URL)') >= 0 && pageJs.indexOf("document.visibilityState === 'hidden'") >= 0
  && pageJs.indexOf("document.addEventListener('visibilitychange', onVisibility)") >= 0
  && pageJs.indexOf('schedule(INBOX_POLL_MS)') >= 0 && pageJs.indexOf('schedule(INBOX_HIDDEN_POLL_MS)') >= 0
  && pageJs.indexOf('rootKids.push(h(PendingInboxBar, {') >= 0 && pageJs.indexOf('inboxState.items') >= 0
  && pageJs.indexOf('const openInbox = function () { setInboxOpen(true); loadInbox() }') >= 0
  && v7InboxJs.indexOf("className: 'ec-inbox-bar'") >= 0 && v7InboxJs.indexOf("'aria-haspopup': 'dialog'") >= 0
  && v7InboxJs.indexOf("'aria-label': loaded ? t('groupInboxOpenAria', { n: count }) : t('groupInboxTitle')") >= 0
  && v7InboxJs.indexOf("ec-inbox-badge--unknown") >= 0 && v7InboxJs.indexOf("ec-inbox-badge--zero") >= 0)
check('v7 inbox drawer: 3 type labels + where/member/summary/time, native-button items (keyboard), dialog aria, empty/loading/failure/stale, never codes or approve/send, no preflight type', src.indexOf('function groupInboxTypeKey(type)') >= 0 && src.indexOf("if (type === 'remote_approval') return 'groupInboxTypeRemote'") >= 0 && src.indexOf("if (type === 'deepseek_needs_user') return 'groupInboxTypeNeedsUser'") >= 0 && src.indexOf("if (type === 'gemini_handoff') return 'groupInboxTypeHandoff'") >= 0 && src.indexOf("if (type === 'preflight')") === -1 && v7InboxJs.indexOf("role: 'dialog', 'aria-modal': 'true'") >= 0 && v7InboxJs.indexOf("type: 'button', className: 'ec-inbox-item'") >= 0 && v7InboxJs.indexOf("onClick: function () { if (typeof props.onJump === 'function') props.onJump(it) }") >= 0 && v7InboxJs.indexOf("groupInboxWhen(t, it, now)") >= 0 && v7InboxJs.indexOf("t('groupInboxMember', { name: member })") >= 0 && v7InboxJs.indexOf("t('groupInboxCodeHint')") >= 0 && v7InboxJs.indexOf("t('groupInboxEmpty')") >= 0 && v7InboxJs.indexOf("t('groupInboxLoading')") >= 0 && v7InboxJs.indexOf("t('groupInboxLoadFailed', { msg: props.error })") >= 0 && v7InboxJs.indexOf("t('groupInboxStaleNotice')") >= 0 && v7InboxJs.indexOf("t('groupInboxRetry')") >= 0 && !/verification_code|verificationCode|secretValue|approve\(|claim-code|group\/send/.test(v7InboxJs) && !/localStorage|sessionStorage|writeLocal/.test(v7InboxJs))
check('v8 inbox jump targets: needs-user/handoff select room + group mode and restore focus anchors; private remote selects room + dm:intranet with callerSessionId; no preflight jump or restoreTick', pageJs.indexOf('const jumpFromInbox = function (item) {') >= 0 && pageJs.indexOf('setInboxOpen(false)') >= 0 && pageJs.indexOf('const meta = roomMetaById.get(gid)') >= 0 && pageJs.indexOf("const anchor = meta && typeof meta.anchorSessionId === 'string' ? meta.anchorSessionId : ''") >= 0 && pageJs.indexOf("applyRoomMode(gid, 'group', anchor, false).then(function () {") >= 0 && pageJs.indexOf("setInboxFocus({ kind: 'preflight'") === -1 && pageJs.indexOf("kind: 'run', groupId: gid,") >= 0 && pageJs.indexOf("runId: typeof item.runId === 'string' ? item.runId : ''") >= 0 && pageJs.indexOf("memberId: typeof item.memberId === 'string' ? item.memberId : ''") >= 0 && pageJs.indexOf("remoteRequestId: typeof item.remoteRequestId === 'string' ? item.remoteRequestId : ''") >= 0 && pageJs.indexOf('const rid = roomIdForAnchor(sid)') >= 0 && pageJs.indexOf("applyRoomMode(rid, 'dm:intranet', sid, false)") >= 0 && pageJs.indexOf("setInboxNotice(t('groupInboxJumpMissing'))") >= 0 && pageJs.indexOf("setInboxNotice(t('groupInboxRemoteOffline'))") >= 0 && pageJs.indexOf("setInboxNotice(t('groupInboxRemoteNoSession'))") >= 0 && src.indexOf("'data-run-id': run.id") >= 0 && src.indexOf("'data-member-id': memberId") >= 0 && src.indexOf("'data-remote-request-id'") >= 0 && src.indexOf("'[data-member-id=\"' + mid + '\"]'") >= 0 && src.indexOf("'[data-remote-request-id=\"' + rid + '\"]'") >= 0 && src.indexOf("scrollIntoView({ block: 'center', behavior: 'smooth' })") >= 0 && src.indexOf("' ec-group-highlight'") >= 0 && src.indexOf("' ec-group-member-highlight'") >= 0 && src.indexOf('setAnchorHighlight({ runId: ft.runId || \'\', memberId: ft.memberId || \'\', remoteRequestId: ft.remoteRequestId || \'\', stamp: jumpSeq })') >= 0 && pageJs.indexOf('focusTarget: inboxFocus && inboxFocus.groupId === selectedGroupId ? inboxFocus : null') >= 0 && pageJs.indexOf('restoreTick:') === -1 && pageJs.indexOf('pendingPreflight:') === -1)
check('v18 preflight removed: no preflight endpoints/state/handlers/pendingClarify in client; composer has single send path and fillDraft support', src.indexOf('GROUP_PREFLIGHT_URL') === -1 && src.indexOf('GROUP_PREFLIGHT_DISMISS_URL') === -1 && pageJs.indexOf('preflightGroup') === -1 && pageJs.indexOf('groupPendingPreflight') === -1 && composerJs.indexOf('runPreflight') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf('preflightChecking') === -1 && composerJs.indexOf('const buildSendPayload = function (text, gid, override) {') >= 0 && composerJs.indexOf('const doSend = function (payload, text, gid, seq) {') >= 0 && composerJs.indexOf('const submit = function () {') >= 0 && composerJs.indexOf('doSend(buildSendPayload(text, gid, override), text, gid, seq)') >= 0 && composerJs.indexOf('const fillSeqRef = useRef(0)') >= 0 && composerJs.indexOf('draftRef.current = text') >= 0 && composerJs.indexOf('setDraftState(text)') >= 0 && composerJs.indexOf('clarification') === -1 && composerJs.indexOf('preflightId') === -1 && workspaceJs.indexOf('onPreflight') === -1 && workspaceJs.indexOf('pendingPreflight') === -1 && workspaceJs.indexOf('fillDraft: composerFill') >= 0)
const v7LocaleKeys = ['groupInboxTitle', 'groupInboxTitleN', 'groupInboxHint', 'groupInboxEmpty', 'groupInboxLoading', 'groupInboxLoadFailed', 'groupInboxLoadFailedShort', 'groupInboxStaleNotice', 'groupInboxRetry', 'groupInboxOpenAria', 'groupInboxCountUnknown', 'groupInboxTypeRemote', 'groupInboxTypeNeedsUser', 'groupInboxTypeHandoff', 'groupInboxWhereRemote', 'groupInboxWhereGroup', 'groupInboxMember', 'groupInboxCodeHint', 'groupInboxWaitMinutes', 'groupInboxWaitUnderMinute', 'groupInboxExpiresIn', 'groupInboxExpired', 'groupInboxExpiresSoon', 'groupInboxGo', 'groupInboxJumpMissing', 'groupInboxRemoteOffline', 'groupInboxRemoteNoSession', 'groupMemoryExposureAllow', 'groupMemoryExposureBlock', 'groupMemoryExposureLabel', 'groupMemoryExposureHint', 'groupMemorySlotLabel', 'groupMemorySlotPlaceholder', 'groupMemorySlotTag', 'groupMemorySlotInvalid', 'groupMemoryDeleteHint', 'groupMemorySavedBlocked']
check('v7 locale: all inbox/memory-exposure/slot/honest-forget keys exist in zhNative + enBase (no fallback), group literal count grown', v7LocaleKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && gGroupKeys.length >= 280, gGroupKeys.length + ' group keys')
check('v7 CSS: inbox bar/badge/drawer/item + exposure tags + highlight rules defined in v7 block; only real tokens, no hex', v7Css.length > 0
  && /\.ec-inbox-bar\{/.test(v7Css) && /\.ec-inbox-bar-btn\{/.test(v7Css) && /\.ec-inbox-badge\{/.test(v7Css) && /\.ec-inbox-badge--zero\{/.test(v7Css) && /\.ec-inbox-badge--unknown\{/.test(v7Css)
  && /\.ec-inbox-drawer\{/.test(v7Css) && /\.ec-inbox-item\{/.test(v7Css) && /\.ec-inbox-item:focus-visible\{/.test(v7Css) && /\.ec-inbox-empty\{/.test(v7Css) && /\.ec-inbox-code-hint\{/.test(v7Css)
  && /\.ec-group-tag--blocked\{/.test(v7Css) && /\.ec-group-tag--exposed\{/.test(v7Css) && /\.ec-group-highlight\{/.test(v7Css) && /\.ec-group-member-highlight\{/.test(v7Css) && /\.ec-group-memory-exposure-hint\{/.test(v7Css)
  && v7Css.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(v7Css))
check('v7 safety: inbox/preflight restore code never renders verification codes or HTML, never persists preflight locally, no console.log/DBG', !/verification_code|verificationCode|dangerouslySetInnerHTML|innerHTML\s*=|console\.log|DBG-/.test(v7InboxJs + v7ComposerRestore))

// --- v5: Antigravity quota exhausted → Gemini App manual handoff (browser mode) ----
const v5CssStart = css.indexOf('/* ==== v5 Gemini App manual handoff (browser mode) ==== */')
const v5Css = v5CssStart >= 0 ? css.slice(v5CssStart) : ''
check('v5 endpoints/constants: 3 handoff POST URLs + the single public Gemini App page; legacy AGY quota URL/constant removed; 20000-char paste cap', src.indexOf('GEMINI_QUOTA_URL') === -1 && src.indexOf('/agy-panel/api/gemini/quota') === -1 && src.indexOf("const GROUP_HANDOFF_IMPORT_URL = '/agy-panel/api/group/handoff/import'") >= 0 && src.indexOf("const GROUP_HANDOFF_SKIP_URL = '/agy-panel/api/group/handoff/skip'") >= 0 && src.indexOf("const GROUP_HANDOFF_RETRY_URL = '/agy-panel/api/group/handoff/retry'") >= 0 && src.indexOf("const GEMINI_APP_URL = 'https://gemini.google.com/app'") >= 0 && src.indexOf('const GROUP_HANDOFF_MAX_TEXT_CHARS = 20000') >= 0)
check('v5 status keys/classes: waiting_handoff/needs_handoff/skipped mapped, amber pill, no spinner for waiting; waiting list row uses amber dot', src.indexOf("case 'waiting_handoff': return 'groupStatusWaitingHandoff'") >= 0 && src.indexOf("case 'needs_handoff': return 'groupStatusNeedsHandoff'") >= 0 && src.indexOf("case 'skipped': return 'groupStatusSkipped'") >= 0 && /const spin = status === 'running'/.test(src) && src.indexOf("|| status === 'waiting_handoff' || status === 'needs_handoff' || status === 'skipped') ? 'warn'") >= 0 && src.indexOf("className: 'ec-group-row-run ec-group-row-run--waiting'") >= 0 && src.indexOf("className: 'ec-group-row-waitdot'") >= 0 && src.indexOf('const waitingHandoff = status === \'waiting_handoff\'') >= 0)
check('v5 handoff member card: amber header/explain/reason/reset, copy+open buttons, read-only prompt <pre> toggle with aria-expanded/controls, no auto-select/HTML', memberRunJs.indexOf("const hPromptPair = useState(false)") >= 0 && memberRunJs.indexOf("status === 'needs_handoff'") >= 0 && memberRunJs.indexOf("'aria-label': t('groupHandoffTitle'), 'data-handoff-card': '1'") >= 0 && memberRunJs.indexOf("t('groupHandoffExplain')") >= 0 && memberRunJs.indexOf("t('groupHandoffReason')") >= 0 && memberRunJs.indexOf("t('groupHandoffResetLine'") >= 0 && memberRunJs.indexOf("h('pre', { className: 'ec-handoff-prompt', tabIndex: 0, 'aria-label': t('groupHandoffPromptLabel') }, handoffPrompt)") >= 0 && memberRunJs.indexOf("'aria-expanded': hPromptOpen ? 'true' : 'false'") >= 0 && memberRunJs.indexOf("'aria-controls': promptId") >= 0 && memberRunJs.indexOf('contentEditable') === -1 && memberRunJs.indexOf('dangerouslySetInnerHTML') === -1 && memberRunJs.indexOf('innerHTML') === -1 && memberRunJs.indexOf('window.getSelection') === -1)
check('v5 handoff copy/open: only user click handlers call copyText/window.open; opener is the public URL with _blank + noopener,noreferrer; failed copy never reports success', memberRunJs.indexOf('const doHandoffCopy = function (alsoOpen) {') >= 0 && memberRunJs.indexOf('const opened = alsoOpen ? openGeminiApp() : false') >= 0 && memberRunJs.indexOf("window.open(GEMINI_APP_URL, '_blank', 'noopener,noreferrer')") >= 0 && (memberRunJs.match(/window\.open\(/g) || []).length === 1 && (memberRunJs.match(/copyText\(handoffPrompt\)/g) || []).length === 1 && memberRunJs.indexOf('useEffect') === -1 && memberRunJs.indexOf("setHError(t('groupHandoffCopyFailed'))") >= 0 && memberRunJs.indexOf("setHPromptOpen(true); setHNotice('')") >= 0 && memberRunJs.indexOf("if (openGeminiApp()) setHNotice(t('groupHandoffAppOpened'))") >= 0)
check('v5 handoff paste/import: textarea maxLength 20000 + placeholder/aria, local empty/too-long checks, trimmed payload {group_id,run_id,member_id,text}, loading + double-submit guard, failure keeps input, success clears + notice', memberRunJs.indexOf("const hPastePair = useState('')") >= 0 && memberRunJs.indexOf("maxLength: GROUP_HANDOFF_MAX_TEXT_CHARS") >= 0 && memberRunJs.indexOf("placeholder: t('groupHandoffPastePlaceholder'), 'aria-label': t('groupHandoffPasteAria')") >= 0 && memberRunJs.indexOf("if (trimmed.length > GROUP_HANDOFF_MAX_TEXT_CHARS) { setHError(t('groupHandoffTooLong')); return }") >= 0 && memberRunJs.indexOf('return props.onHandoffImport({ group_id: groupId, run_id: runId, member_id: memberId, text: trimmed })') >= 0 && memberRunJs.indexOf('if (hBusy) return') >= 0 && memberRunJs.indexOf("disabled: !!hBusy || !String(hPaste).trim()") >= 0 && memberRunJs.indexOf("setHBusy('import'); setHError(''); setHNotice('')") >= 0 && memberRunJs.indexOf("setHBusy(''); setHPaste(''); setHNotice(t('groupHandoffImported'))") >= 0 && memberRunJs.indexOf("setHBusy(''); setHError(remoteErrorText(t, err, 'groupHandoffImportFailed'))") >= 0 && memberRunJs.indexOf("String(hPaste.length) + ' / ' + String(GROUP_HANDOFF_MAX_TEXT_CHARS)") >= 0)
check('v5 handoff retry/skip/cancel: retry payload + loading + error keep, skip disclosure before confirm + payload + loading, cancel uses workspace handler', memberRunJs.indexOf("return props.onHandoffRetry({ group_id: groupId, run_id: runId, member_id: memberId })") >= 0 && memberRunJs.indexOf("hBusy === 'retry' ? t('groupHandoffRetrying') : t('groupHandoffRetryBtn')") >= 0 && memberRunJs.indexOf("setHConfirmSkip(true); setHError('')") >= 0 && memberRunJs.indexOf('hConfirmSkip ? h(\'div\', { className: \'ec-handoff-skip-confirm\'') >= 0 && memberRunJs.indexOf("return props.onHandoffSkip({ group_id: groupId, run_id: runId, member_id: memberId })") >= 0 && memberRunJs.indexOf("hBusy === 'skip' ? t('groupHandoffSkipping') : t('groupHandoffSkipConfirmBtn')") >= 0 && memberRunJs.indexOf("t('groupHandoffSkipConfirmText')") >= 0 && memberRunJs.indexOf('onClick: function () { if (typeof props.onCancel === \'function\') props.onCancel() }') >= 0 && memberRunJs.indexOf("role: 'alert'") >= 0 && memberRunJs.indexOf("role: 'status'") >= 0 && memberRunJs.indexOf("t('groupHandoffLastError', { msg: lastErr })") >= 0)
check('v5 handoff safety: no cookies/storage/Google credentials/auto browser automation in the card; no raw HTML; no direct fetch', !/document\.cookie|localStorage|sessionStorage|writeLocal|google\.com\/accounts|accounts\.google|verification_code|verificationCode/.test(memberRunJs) && memberRunJs.indexOf('fetch(') === -1 && memberRunJs.indexOf('navigator.clipboard') === -1 && memberRunJs.indexOf('dangerouslySetInnerHTML') === -1 && memberRunJs.indexOf('innerHTML') === -1 && memberRunJs.indexOf('console.log') === -1)
check('v5 run card waiting/skip: waiting synthesis note (multi vs single) without fake spinner; skipped member note; handoff handlers/cancel/groupId passed down; data anchors kept', runCardJs.indexOf("const calledCount = Array.isArray(run.called) ? run.called.length : members.length") >= 0 && runCardJs.indexOf("!synth && run.status === 'waiting_handoff' ? h('div', { className: 'ec-group-synth ec-group-synth--waiting', role: 'status' }") >= 0 && runCardJs.indexOf("t(calledCount >= 2 ? 'groupHandoffWaitSynthesisMulti' : 'groupHandoffWaitSynthesisSingle')") >= 0 && runCardJs.indexOf('groupId: group.id, run: run, member: m') >= 0 && runCardJs.indexOf('onHandoffImport: props.onHandoffImport, onHandoffSkip: props.onHandoffSkip, onHandoffRetry: props.onHandoffRetry') >= 0 && runCardJs.indexOf('onCancel: props.onCancel, canceling: props.canceling') >= 0 && memberRunJs.indexOf("status === 'skipped'") >= 0 && memberRunJs.indexOf("t('groupHandoffSkippedNote')") >= 0 && src.indexOf("'data-run-id': run.id") >= 0 && src.indexOf("'data-member-id': memberId") >= 0 && src.indexOf("'data-handoff-card': '1'") >= 0)
check('v5 imported message source badge: gemini-app detected, badge is the visible header name Gemini · 经 Gemini App（手动）, channel data attr, ordinary Gemini header unchanged', messageItemJs.indexOf("const isGeminiApp = msg.channel === 'gemini-app'") >= 0 && messageItemJs.indexOf("isGeminiApp ? t('groupChannelGeminiApp') : displayName") >= 0 && messageItemJs.indexOf("'data-channel': typeof msg.channel === 'string' ? msg.channel : undefined") >= 0 && messageItemJs.indexOf("' ec-group-msg-name--gemini-app'") >= 0 && src.indexOf("if (channel === 'gemini-app') return t('groupChannelGeminiAppShort')") >= 0 && src.indexOf("if (channel === 'agy') return t('groupChannelAgy')") >= 0)
  check('v5 distribution drawer: Gemini App fallback + v17 voice cleanup defaults/payload/hints; legacy habit/clarify/preflight toggles removed; toneMode untouched', distributionJs.indexOf('geminiAppFallback: g.geminiAppFallback !== false,') >= 0 && distributionJs.indexOf('geminiAppFallback: src.geminiAppFallback === true,') >= 0 && distributionJs.indexOf('geminiAppFallback: true, voiceCleanup: true, autoEffort: true, approval: \'local\', memberTimeoutSec: null,') >= 0 && distributionJs.indexOf('checked: form.geminiAppFallback !== false') >= 0 && distributionJs.indexOf("patchForm({ geminiAppFallback: !!(e && e.target && e.target.checked) })") >= 0 && distributionJs.indexOf("t('groupDistGeminiAppFallbackHint')") >= 0 && distributionJs.indexOf('voiceCleanup: g.voiceCleanup !== false,') >= 0 && distributionJs.indexOf('voiceCleanup: src.voiceCleanup !== false,') >= 0 && distributionJs.indexOf('checked: form.voiceCleanup !== false') >= 0 && distributionJs.indexOf("t('groupDistVoiceCleanupHint')") >= 0 && distributionJs.indexOf('habitFeedback') === -1 && distributionJs.indexOf('clarifyBeforeStart') === -1 && distributionJs.indexOf('preflightExecutor') === -1 && distributionJs.indexOf('toneMode') === -1)
check('v5 quota chip removed: no AGY quota state/fetch/helpers, no ec-group-quota button/class, no groupQuota* locale keys remain; Gemini App handoff card untouched', src.indexOf('GEMINI_QUOTA_URL') === -1 && src.indexOf('/agy-panel/api/gemini/quota') === -1 && src.indexOf('normalizeGeminiQuota') === -1 && src.indexOf('geminiQuotaPct') === -1 && src.indexOf('loadQuota') === -1 && src.indexOf('quotaVisible') === -1 && src.indexOf('quotaExhausted') === -1 && src.indexOf('hasGeminiMember') === -1 && src.indexOf('ec-group-quota') === -1 && src.indexOf('groupQuota') === -1 && workspaceJs.indexOf('ec-group-quota') === -1 && workspaceJs.indexOf("className: 'ec-chat-actions'") >= 0 && workspaceJs.indexOf("className: 'ec-group-tone'") >= 0)
check('v5 wiring: workspace passes handoff handlers + cancel to run cards; page handlers POST exact URLs via postJsonRemote and refresh groups+inbox (retry failure refreshes too, never fabricates success)', workspaceJs.indexOf('onHandoffImport: props.onHandoffImport, onHandoffSkip: props.onHandoffSkip, onHandoffRetry: props.onHandoffRetry') >= 0 && workspaceJs.indexOf('onCancel: doCancel, canceling: canceling') >= 0 && pageJs.indexOf('const handoffGroupImport = function (payload) {') >= 0 && pageJs.indexOf('return postJsonRemote(GROUP_HANDOFF_IMPORT_URL, payload || {}).then(function (json) {') >= 0 && pageJs.indexOf('const handoffGroupSkip = function (payload) {') >= 0 && pageJs.indexOf('return postJsonRemote(GROUP_HANDOFF_SKIP_URL, payload || {}).then(function (json) {') >= 0 && pageJs.indexOf('const handoffGroupRetry = function (payload) {') >= 0 && pageJs.indexOf('return postJsonRemote(GROUP_HANDOFF_RETRY_URL, payload || {}).then(function (json) {') >= 0 && pageJs.indexOf('onHandoffImport: handoffGroupImport, onHandoffSkip: handoffGroupSkip, onHandoffRetry: handoffGroupRetry') >= 0 && pageJs.indexOf('reloadGroups()\n          loadInbox()\n          throw err') >= 0)
const v5LocaleKeys = ['groupDistGeminiAppFallback', 'groupDistGeminiAppFallbackHint', 'groupStatusWaitingHandoff', 'groupStatusNeedsHandoff', 'groupStatusSkipped', 'groupHandoffTitle', 'groupHandoffWaitSynthesisMulti', 'groupHandoffWaitSynthesisSingle', 'groupHandoffExplain', 'groupHandoffReason', 'groupHandoffResetLine', 'groupHandoffCopyAndOpen', 'groupHandoffCopyPrompt', 'groupHandoffOpenApp', 'groupHandoffShowPrompt', 'groupHandoffHidePrompt', 'groupHandoffPromptLabel', 'groupHandoffPromptEmpty', 'groupHandoffCopied', 'groupHandoffCopyFailed', 'groupHandoffAppOpened', 'groupHandoffAppHint', 'groupHandoffPastePlaceholder', 'groupHandoffPasteAria', 'groupHandoffImportBtn', 'groupHandoffImporting', 'groupHandoffImported', 'groupHandoffImportFailed', 'groupHandoffRetryBtn', 'groupHandoffRetrying', 'groupHandoffRetryFailedFallback', 'groupHandoffSkipBtn', 'groupHandoffSkipConfirmText', 'groupHandoffSkipConfirmBtn', 'groupHandoffSkipCancel', 'groupHandoffSkipping', 'groupHandoffSkipFailed', 'groupHandoffEmptyText', 'groupHandoffTooLong', 'groupHandoffLastError', 'groupHandoffSkippedNote', 'groupChannelGeminiApp', 'groupChannelGeminiAppShort']
check('v5 locale: all handoff keys exist in zhNative AND enBase (translated, no key fallback); removed groupQuota* keys absent from BOTH dictionaries', v5LocaleKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && ['groupQuotaAria', 'groupQuotaLoading', 'groupQuotaUnknown', 'groupQuotaLabel', 'groupQuotaExhaustedSuffix', 'groupQuotaResetsLine', 'groupQuotaRefreshTitle'].every(function (k) { return gZhBlock.indexOf('      ' + k + ':') === -1 && gEnBlock.indexOf('      ' + k + ':') === -1 }) && gGroupKeys.length >= 330, gGroupKeys.length + ' group keys')
check('v5 CSS: handoff card/buttons/prompt/paste/skip-confirm/notice/error, wait dot/pill, waiting synth, gemini-app name kept; removed quota chip styles absent — theme tokens only, no hex', v5Css.length > 0 && !/\.ec-group-quota/.test(css) && /\.ec-group-row-run--waiting\{/.test(v5Css) && /\.ec-group-row-waitdot\{/.test(v5Css) && /\.ec-group-tag--waiting\{/.test(v5Css) && /\.ec-handoff-card\{/.test(v5Css) && /\.ec-handoff-head\{/.test(v5Css) && /\.ec-handoff-dot\{/.test(v5Css) && /\.ec-handoff-actions\{/.test(v5Css) && /\.ec-handoff-prompt\{/.test(v5Css) && /\.ec-handoff-prompt\{[^}]*user-select:text/.test(v5Css) && /\.ec-handoff-paste\{/.test(v5Css) && /\.ec-handoff-skip-confirm\{/.test(v5Css) && /\.ec-handoff-notice\{/.test(v5Css) && /\.ec-handoff-error\{/.test(v5Css) && /\.ec-group-synth--waiting\{/.test(v5Css) && /\.ec-group-msg-name--gemini-app\{/.test(v5Css) && v5Css.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(v5Css))

// --- 10. v8 room model (Gemini room model + ORCA-informed isolation) ---------
check('v8 room id/mode helpers mirror backend: sha256 r-<hash12>, mode enum, local room mode memory', /const LS_ROOM_MODES = 'ec\.room\.modes\.v1'/.test(src)
  && src.indexOf('function sha256Hex(input)') >= 0 && src.indexOf('function roomIdForAnchor(anchorSessionId)') >= 0
  && src.indexOf("return s ? 'r-' + sha256Hex(s).slice(0, 12) : ''") >= 0
  && src.indexOf('function normalizeRoomMode(mode)') >= 0 && src.indexOf('function readRoomModes()') >= 0 && src.indexOf('function writeRoomMode(roomId, mode)') >= 0
  && src.indexOf('function roomModeToEmployee(mode)') >= 0 && src.indexOf('function roomModeFromState(groupMode, employee)') >= 0)
check('v8 room endpoints + hooks: rooms snapshot/meta hook returns rooms + hiddenSessionIds (hub AND clarify), group hook accepts title hint', ["ROOMS_SNAPSHOT_URL", '/agy-panel/api/rooms/snapshot'], ["ROOM_MODE_URL", '/agy-panel/api/rooms/mode'], ["ROOM_ANCHOR_URL", '/agy-panel/api/rooms/anchor'].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 })
  && src.indexOf('function useRoomsSnapshot(active, refreshKey)') >= 0 && src.indexOf('function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title)') >= 0
  && src.indexOf('hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds)') >= 0 && src.indexOf('rooms: Array.isArray(json && json.rooms)') >= 0
  && pageJs.indexOf('const roomsState = useRoomsSnapshot(true, roomsNonce)') >= 0 && pageJs.indexOf('const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)') >= 0)
check('v8 RoomModeBar fixed strip offers group + employees, health-filtered intranet, accessible pressed state and room-level shared memory action', src.indexOf('function RoomModeBar(props)') >= 0 && src.indexOf("className: 'ec-room-bar'") >= 0 && src.indexOf("if (props.healthAvailable) ids.push('intranet')") >= 0 && src.indexOf("'aria-pressed': active ? 'true' : 'false'") >= 0 && src.indexOf('props.sharedMemoryAction || null') >= 0 && pageJs.indexOf('sharedMemoryAction: h(\'button\'') >= 0 && pageJs.indexOf("t('groupMemoryBtn')") >= 0)
check('v8 unified list: no group list/rail/mobile strip UI; buildWorkspaceTree accepts extra migrated-room rows and places them under matching cwd', pageJs.indexOf("h(GroupListPane,") === -1 && pageJs.indexOf("h(EmployeeRail,") === -1 && pageJs.indexOf("h(MobileStrip,") === -1 && pageJs.indexOf("h(GroupCreateDialog,") === -1
  && src.indexOf('function buildWorkspaceTree(mode, workspaces, rows, pinnedIds, collapsed, t, extraRows)') >= 0 && src.indexOf('const extraList = Array.isArray(extraRows) ? extraRows : []') >= 0 && src.indexOf('normalizePath(er.session.cwd) === itemPath') >= 0
  && pageJs.indexOf('const roomRows = baseRoomRows.map(function (row) {') >= 0 && pageJs.indexOf('const extraRoomRows = []') >= 0 && pageJs.indexOf('legacyRoom: true') >= 0 && pageJs.indexOf('buildWorkspaceTree(viewPrefs.groupBy, workspaces, roomRows, pinnedIds, viewPrefs.collapsed, t, extraRoomRows)') >= 0)
check('v8 room/meta merge: native rows derive r- id, legacy room rows dedupe by claimed anchor, internal ids excluded before tree', pageJs.indexOf('const roomMetaById = new Map()') >= 0 && pageJs.indexOf('const roomMetaByAnchor = new Map()') >= 0 && pageJs.indexOf('const derivedId = roomIdForAnchor(s.id)') >= 0 && pageJs.indexOf('const meta = roomMetaById.get(derivedId) || roomMetaByAnchor.get(s.id) || null') >= 0 && pageJs.indexOf('if (meta.anchorSessionId && visible.some(function (s) { return s.id === meta.anchorSessionId })) continue') >= 0 && pageJs.indexOf('const summary = (meta && meta.lastMessagePreview)') >= 0 && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0)
check('v8 selection stays inside room: sync selectedGroupId from anchor/claimed meta; legacy group without anchor not hijacked by default private picker', pageJs.indexOf('const byAnchor = roomMetaByAnchor.get(selectedId)') >= 0 && pageJs.indexOf('if (rid && selectedGroupId !== rid) setSelectedGroupId(rid)') >= 0 && pageJs.indexOf('if (groupMode && selectedGroupId) return') >= 0 && pageJs.indexOf("else if (normalized === 'group') setSelectedId('')") >= 0 && pageJs.indexOf('const applyRoomMode = function (roomId, mode, anchorId, persist)') >= 0 && pageJs.indexOf('const selectSession = function (id) {') >= 0 && pageJs.indexOf("String(id).indexOf('room:') === 0") >= 0)
check('v8 room-level shared memory drawer available in both modes: opening a native room materializes only room meta (no hub), uses existing memory APIs/save/delete', pageJs.indexOf('const openRoomMemory = function () {') >= 0 && pageJs.indexOf('postJsonRemote(ROOM_MODE_URL, payload).then(function () {') >= 0 && pageJs.indexOf('setRoomMemOpen(true)') >= 0 && pageJs.indexOf("key: 'room-memory'") >= 0 && pageJs.indexOf('groupId: activeRoomId,') >= 0 && pageJs.indexOf('onSaveMemory: saveGroupMemory,') >= 0 && pageJs.indexOf('onDeleteMemory: deleteGroupMemory,') >= 0 && pageJs.indexOf('h(GroupMemoryDrawer, {') >= 0 && pageJs.indexOf('anchor_session_id: selectedId') >= 0)
check('v8 native-room group writes carry anchor only for r- rooms via withRoomAnchor; update includes anchor; no preflight endpoint', pageJs.indexOf('const withRoomAnchor = function (payload) {') >= 0 && pageJs.indexOf("body.group_id.indexOf('r-') === 0 && !body.anchor_session_id") >= 0 && pageJs.indexOf('postJsonRemote(GROUP_SEND_URL, withRoomAnchor(payload))') >= 0 && pageJs.indexOf('GROUP_PREFLIGHT_URL') === -1 && pageJs.indexOf('const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId') >= 0 && pageJs.indexOf('postJsonRemote(url, payload)') >= 0 && pageJs.indexOf('const payload = Object.assign({}, payload || {})') === -1)
check('v8 room locale keys exist in zhNative AND enBase; CSS classes for room bar/modes/shared memory defined with real tokens', ['roomModeGroup', 'roomModeGroupTitle', 'roomModeLabel', 'roomAnchorFailed', 'roomModeFailed'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }) && /\.ec-room-bar\{/.test(css) && /\.ec-room-modes\{/.test(css) && /\.ec-room-mode\{/.test(css) && /\.ec-room-mode--active\{/.test(css) && /\.ec-room-mem-btn\{/.test(css) && /\.ec-ws--room\{/.test(css) && /\.ec-room-bar\{[^}]*var\(--dsw-alias-/.test(css))

// --- 9. no leftover markers / debug ---------------------------------------
// --- 11. v9 workspace UX, embedded new room, native-aligned composers, voice ---
check('v9 directory double-click: workspace group head toggles on dblclick; triangle stops dblclick propagation so single-click contract stays', /className: 'ec-ws-group-head',[\s\S]{0,500}onDoubleClick: function \(e\) \{[\s\S]{0,260}props\.onToggleWorkspace\(section\.workspaceId\)/.test(src) && /onDoubleClick: function \(e\) \{ if \(e && typeof e\.stopPropagation === 'function'\) e\.stopPropagation\(\) \}/.test(src))
check('v9 embedded new conversation: /api/rooms/new fallback + newRoom stays in employee center via ctx.sessions.create({workspaceId}) minting a fresh attached session (no navigation; never connectWorkspace reuse), guards pending anchor, sessions pane new button', src.indexOf("const ROOM_NEW_URL = '/agy-panel/api/rooms/new'") >= 0 && pageJs.indexOf('const newRoom = function (opts) {') >= 0 && pageJs.indexOf('postJsonRemote(ROOM_NEW_URL, payload)') >= 0 && pageJs.indexOf('setPendingNewAnchor(sid)') >= 0 && pageJs.indexOf('applyRoomMode(newRid, mode, sid, false)') >= 0 && pageJs.indexOf('if (pendingNewAnchor && selectedId === pendingNewAnchor) return') >= 0 && pageJs.indexOf('const newDeepSeek = function () { return newRoom() }') >= 0 && src.indexOf("key: 'new-room'") >= 0 && src.indexOf('props.onNewRoom()') >= 0 && src.indexOf('const createEmbeddedSession = async function (opts) {') >= 0 && src.indexOf('return await sessions.create(request)') >= 0 && src.indexOf("typeof sessions.create !== 'function'") >= 0 && src.indexOf('request.workspaceId = opts.workspaceId') >= 0 && src.indexOf('connectWorkspace(wsId)') === -1 && pageJs.indexOf('props.createSession({ workspaceId: wsId })') >= 0)
check('P6 workspace creation and last active archive', src.includes("className: 'ec-ws-new'") && src.includes("props.onNewRoom({ workspaceId: section.workspaceId })") && pageJs.includes("return newRoom({ workspaceId: owner.workspaceId })") && src.indexOf('return ctrl.archiveSession(sessionId, opts)') >= 0 && src.indexOf('return ctrl.archiveSession(sessionId, opts)') < src.indexOf('return ws.archiveSession(sessionId, opts)'))
check('P4 template and draft include room anchor', src.includes('anchor_session_id: props.anchorId || group.anchorSessionId') && src.includes('...roomFields, prompt: prompt') && src.includes("scope === 'global' ? {} : roomFields"))
check('v9 native-like composer: shared embedded geometry variables, reserved 22px+ stats dock, model seat bottom-right before mic/send, icon primary button, existing send/stop semantic classes retained', /\.ec-native-composer\{display:flex;flex-direction:column;align-items:center/.test(css) && /\.ec-native-composer \.ec-composer\{[^}]*max-width:min\(calc\(100% - 16px\),912px\)/.test(css) && /\.ec-native-composer-dock\{[^}]*min-height:calc\(22px \+ var\(--dsh-content-font-delta-secondary,0px\)\)/.test(css) && /\.ec-native-primary\{[^}]*width:32px;height:32px/.test(css) && src.indexOf("className: 'ec-composer-bottom ec-native-row'") >= 0 && src.indexOf("className: 'ec-native-trailing'") >= 0 && src.indexOf('modelSeat,') >= 0 && src.indexOf('h(EcVoiceButton, {') >= 0 && src.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && src.indexOf("className: 'ec-stop-btn ec-native-primary'") >= 0)
check('v9 model seats: Gemini uses native-styled select in trailing row; group select maps auto/deepseek/intranet/gemini/custom onto actual manual override payloads', src.indexOf("className: 'ec-model-select ec-native-model-select'") >= 0 && src.indexOf('MODEL_OPTIONS.map') >= 0 && src.indexOf('const selectGroupModel = function (value) {') >= 0 && src.indexOf("setManualMembers([dsMember.id])") >= 0 && src.indexOf("setManualDsChannel(value === 'intranet' ? 'intranet' : 'local')") >= 0 && src.indexOf("groupSeatValue = manualDsChannel === 'intranet' ? 'intranet' : 'deepseek'") >= 0 && src.indexOf("className: 'ec-model-select ec-native-model-select ec-group-model-select'") >= 0 && src.indexOf('groupModelAuto') >= 0 && src.indexOf('groupModelIntranet') >= 0)
check('v9 composer metrics: Gemini aggregates only relay-provided usage fields; fixed dock stays empty when absent; no invented cache/round figures', src.indexOf('function geminiComposerMetrics(data)') >= 0 && src.indexOf('cacheHitPct: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ?') >= 0 && src.indexOf('inputSum + cacheReadSum') >= 0 && src.indexOf('hasAny: hasAny,') >= 0 && src.indexOf('const metrics = geminiComposerMetrics(props.data)') >= 0 && src.indexOf("className: 'ec-native-composer-dock', 'data-composer-dock': ''") >= 0 && src.indexOf('data: props.data, voiceTranscribe: props.voiceTranscribe') >= 0 && src.indexOf('data-native-composer') >= 0)
check('v9 voice input: uses enabled DSH remote.speech.transcribe, captures 16k mono PCM16 WAV, inserts transcript into draft only (never submits), disabled when locked, cancel/cleanup', src.indexOf('function createEcVoiceCapture()') >= 0 && src.indexOf('view.setUint32(24, 16000, true)') >= 0 && src.indexOf("ctx.get('remote.speech')") >= 0 && src.indexOf('speech.transcribe(req, signal)') >= 0 && src.indexOf('const transcribeSpeech = async function (request, signal) {') >= 0 && src.indexOf('voiceTranscribe: transcribeSpeech') >= 0 && src.indexOf('function EcVoiceButton(props)') >= 0 && src.indexOf('typeof onTextRef.current === \'function\'') >= 0 && src.slice(src.indexOf('function EcVoiceButton(props)'), src.indexOf('function ComposerBox(props)')).indexOf('onSend') === -1 && src.indexOf('const insertVoiceText = function (text) {') >= 0 && src.indexOf('const insertGroupVoiceText = function (text) {') >= 0 && pageJs.indexOf('voiceTranscribe: props.voiceTranscribe') >= 0)
check('v9 composer locale keys exist in zhNative and enBase', ['roomNewConversation', 'roomNewCreating', 'roomNewFailed', 'voiceInputTitle', 'voiceInput', 'voiceRequesting', 'voiceRecording', 'voiceTranscribing', 'voiceStop', 'voiceUnavailable', 'voiceStartFailed', 'voiceFailed', 'voiceEmpty', 'composerUsageTitle', 'composerRoundTokens', 'composerTotalTokens', 'composerCacheHit', 'groupModelSeat', 'groupModelAuto', 'groupModelIntranet', 'groupModelMulti'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }))
check('v9 backend embedded new room: runner createRoomSession creates a native session via createHub with validated fallback cwd; route resolves cwd from room or source session first', fs.readFileSync(path.join(here, '..', 'group-runner.js'), 'utf8').indexOf('async function createRoomSession({ cwd = null } = {})') >= 0 && fs.readFileSync(path.join(here, '..', 'group-runner.js'), 'utf8').indexOf('created = await createHub(targetCwd)') >= 0 && fs.readFileSync(path.join(here, '..', 'group-routes.js'), 'utf8').indexOf("if (sub === '/api/rooms/new') {") >= 0 && fs.readFileSync(path.join(here, '..', 'group-routes.js'), 'utf8').indexOf('const created = await runner.createRoomSession({ cwd })') >= 0)
  check('v13.1 package manifest is UTF-8 without BOM (BOM makes DSH bundle loading silently drop the plugin) and declares 0.26.0', (function () { const b = fs.readFileSync(path.join(here, '..', 'package.json')); return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) && JSON.parse(b.toString('utf8')).version === '0.26.0' })())
check('v9/v22 blank-anchor keepalive: visible filter keeps known employee-center room anchors, bound Gemini sessions, remote callers, ChatGPT-bound sessions, selected and pending anchors; newRoom never adopts an occupied anchor', pageJs.indexOf('if (rm && typeof rm.anchorSessionId === \'string\' && rm.anchorSessionId) keepIds.push(rm.anchorSessionId)') >= 0 && pageJs.indexOf('if (id && kb && kb.bound) keepIds.push(id)') >= 0 && pageJs.indexOf('remoteKnownRef.current.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0 && pageJs.indexOf('knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0 && pageJs.indexOf('}, [sessionsState, workspaces, selectedId, mainViewId, groupHubVersion, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor])') >= 0 && src.indexOf('knownBindingsVersion += 1') >= 0 && pageJs.indexOf('const occupied = !sid || sid === selectedId || roomMetaByAnchor.has(sid)') >= 0 && pageJs.indexOf('if (occupied) {') >= 0 && pageJs.indexOf('postJsonRemote(ROOM_NEW_URL, payload).then(function (json) {') >= 0)
check('v9 voice boundary guard: 120s auto stop, 4 MiB WAV precheck, service availability precheck before microphone, phaseRef, visibility cancel, voiceTooLarge locale', src.indexOf('timerRef.current = setTimeout(function () { void stop() }, 120000)') >= 0 && src.indexOf('bytes.byteLength > 4 * 1024 * 1024') >= 0 && src.indexOf("if (availableNow() === false) { setMessage(t('voiceUnavailable')); setPhase('error'); return }") >= 0 && src.indexOf('const phaseRef = useRef(\'idle\')') >= 0 && src.indexOf('if (document.hidden && phaseRef.current === \'recording\') reset()') >= 0 && src.indexOf('const voiceAvailable = function () {') >= 0 && src.indexOf('voiceAvailable: voiceAvailable') >= 0 && src.indexOf('const voiceAvailable = function () {') >= 0 && src.indexOf('available: props.voiceAvailable, transcribe: props.voiceTranscribe') >= 0 && gZhBlock.indexOf('      voiceTooLarge: \'') >= 0 && gEnBlock.indexOf('      voiceTooLarge: \'') >= 0)
check('v12 DeepSeek private chat restores full DSH native InputBar (not CSS-hidden); embedded conversation.content owns InputBar, approval/question cards, hero, attachments, slash commands and stats dock', src.indexOf("h('div', { className: 'ec-native-surface' },") >= 0 && src.indexOf('variant: \'embedded\', phase: phase, hero: hero, onWorkspaceSelected: onPick') >= 0 && src.indexOf('.ec-native-surface [data-slot="conversation.composer.bar"]{display:none!important}') === -1 && src.indexOf('[data-conversation-region="composer"]{visibility:hidden') === -1 && src.indexOf('.ec-native-wrap>.ec-deepseek-composer{position:absolute') === -1)
check('v12 Gemini/group/intranet custom composers share 1:1 native InputBar styling tokens (stroke color, blue caret, caption placeholder, scrollbar-gutter alignment) and expanded full-width voice bar', css.indexOf('--dsw-elevation-stroke-color:var(--dsw-alias-border-l2)') >= 0 && css.indexOf('caret-color:var(--dsw-alias-state-business-primary)') >= 0 && css.indexOf('.ec-native-composer .ec-native-input::placeholder{color:var(--dsw-alias-label-caption)}') >= 0 && css.indexOf('padding:0 calc(8px + var(--dsh-scrollbar-width,8px) + 2px) 4px 8px') >= 0 && css.indexOf('.ec-native-composer .ec-native-row--voice .ec-native-trailing{flex:1 1 auto;margin-left:0;width:100%}') >= 0 && src.indexOf("'data-native-composer': 'intranet'") >= 0)
check('v12 private workspaces (DeepSeek/Gemini/intranet) remove redundant topbar new-chat buttons so left sidebar + New conversation is the single room creation entry', src.slice(src.indexOf('function ChatHeader('), src.indexOf('function BusyBanner(')).indexOf("ec-btn--new") === -1 && src.slice(src.indexOf('function DeepSeekWorkspaceNative('), src.indexOf('function ProcessDrawer(')).indexOf("key: 'new'") === -1 && src.slice(src.indexOf('function RemoteWorkspace('), src.indexOf('function GroupListPaneInner(')).indexOf("key: 'new'") === -1 && src.indexOf("key: 'new-room'") >= 0)
check('v12 composer focus cleanup: no big focus outline on textarea or card focus-within, while preserving keyboard :focus-visible on model select', css.indexOf('.ec-native-composer .ec-native-input:focus,.ec-native-composer .ec-native-input:focus-visible{outline:0!important;box-shadow:none!important}') >= 0 && css.indexOf('.ec-native-composer .ec-native-model-select:focus:not(:focus-visible){outline:0!important;box-shadow:none!important}') >= 0 && css.indexOf('.ec-native-composer .ec-composer:focus-within{outline:0!important;border-color:transparent!important;box-shadow:var(--dsw-elevation-soft,none)!important}') >= 0)
check('v12 voice recording waveform: AnalyserNode RMS + AudioContext resume + track.ended + Escape/blur cancel; rAF SVG EcVoiceWaveform updates line geometry without React interval churn; onActiveChange expands full row', src.indexOf('levelSource = context.createMediaStreamSource(stream)') >= 0 && src.indexOf('analyser.getByteTimeDomainData(levelData)') >= 0 && src.indexOf('context.resume()') >= 0 && src.indexOf("tr.addEventListener('ended'") >= 0 && src.indexOf('function EcVoiceWaveform(props)') >= 0 && src.indexOf("className: 'ec-voice-wave-svg'") >= 0 && src.indexOf('requestAnimationFrame(draw)') >= 0 && src.indexOf("onActiveChangeRef.current(expanded)") >= 0 && src.indexOf("e.key === 'Escape'") >= 0 && src.indexOf("window.addEventListener('blur', onBlur)") >= 0)
check('v12 (B1) native Timeline task dock jump: bubble-phase onClick lets TaskDock update its own tab state first, then openNativeTimeline navigates and subscribes to sidebarRight.mounted + retry so openTabIn succeeds after store adoption; adoptNativeSession syncs selectedGroupId', src.indexOf('function isTimelineJumpClick(target) {') >= 0 && src.indexOf("if (target.closest('.timeline-dock-remove')) return false") >= 0 && src.indexOf("return !!target.closest('.timeline-dock')") >= 0 && src.indexOf("'data-native-session': sessionId, onClick: onNativeClick") >= 0 && src.indexOf('const openNativeTimeline = function (sessionId) {') >= 0 && src.indexOf('try { openSession(sessionId) }') >= 0 && src.indexOf("sb.openTabIn(sessionId, 'timeline')") >= 0 && src.indexOf('sb.mounted.subscribe') >= 0 && src.indexOf('if (rid) setSelectedGroupId(rid)') >= 0)
check('v12.1 native-exact composer parity: content-box 27px dock, 880/912px stream & group top alignment, empty-draft 36px collapse, native StatsPills K/M tok + detail dialog + sprite icons, 80-bar waveform, no idle Enter hint in group/remote', css.indexOf('.ec-native-composer-dock{display:flex;align-items:center;justify-content:center;gap:12px;max-width:100%;padding-top:4px;min-height:calc(22px + var(--dsh-content-font-delta-secondary,0px));box-sizing:content-box}') >= 0 && css.indexOf('.ec-stream-inner{flex:1 1 auto;width:100%;max-width:min(calc(100% - 32px),880px)') >= 0 && css.indexOf('.ec-remote-stream-inner{width:100%;max-width:min(calc(100% - 32px),880px)') >= 0 && css.indexOf('.ec-group-composer-top{width:100%;max-width:min(calc(100% - 16px),912px)') >= 0 && src.indexOf("if (!draft) { el.style.height = '36px'; return }") >= 0 && src.indexOf('function formatCompactTokens(value)') >= 0 && src.indexOf('function GeminiStatsDock(props)') >= 0 && src.indexOf('#dsw-icon-database-outline-regular') >= 0 && src.indexOf('#dsw-icon-gauge-outline-regular') >= 0 && src.indexOf('#dsw-icon-microphone-outline-regular') >= 0 && src.indexOf('Array.from({ length: 80 }') >= 0 && src.slice(src.indexOf('function RemoteComposer(props)'), src.indexOf('function RemoteRecordCard(props)')).indexOf("t('hintEnter')") === -1 && src.slice(src.indexOf('function GroupComposer(props)'), src.indexOf('function groupDistributionForm(group)')).indexOf("t('groupComposerHint')") === -1)
check('v13 session archive: hover archive + more (...) buttons + right-click native contextMenus.open + legacy room /api/rooms/archive + active-session confirm modal + archived legacy hidden', src.indexOf("const ROOM_ARCHIVE_URL = '/agy-panel/api/rooms/archive'") >= 0 && src.indexOf('#dsw-icon-archive-outline-regular') >= 0 && src.indexOf('#dsw-icon-ellipsis-outline-regular') >= 0 && src.indexOf("cm.open({ kind: 'session', value: { sessionId: sessionId, displayTitle: displayTitle || sessionId } }, point)") >= 0 && src.indexOf('ws.archiveSession(sessionId, opts)') >= 0 && src.indexOf('if (meta.archived === true) continue') >= 0 && src.indexOf('pendingArchiveConfirm') >= 0 && ['archiveSession', 'sessionMoreActions', 'archiveSuccess', 'archiveFailed', 'archiveConfirmTitle', 'archiveConfirmDesc', 'archiveConfirmAction'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }))
check('v11 composer placeholders are distinct: DeepSeek uses deepSeekComposerPlaceholder, Gemini uses geminiComposerPlaceholder, both keys in zh/en; group keeps its own placeholder', src.indexOf("placeholder: t('deepSeekComposerPlaceholder'), 'aria-label': t('deepSeekComposerPlaceholder')") >= 0 && src.indexOf("busyOther ? t('placeholderBusy') : t('geminiComposerPlaceholder')") >= 0 && src.indexOf("'aria-label': t('geminiComposerPlaceholder')") >= 0 && ['deepSeekComposerPlaceholder', 'geminiComposerPlaceholder'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }))
check('no leftover __PART marker', !/__PART/.test(src))
check('no console.log debug statements', !/console\.log\(/.test(src))

// --- v18 lean workflow checks ---
check('v18 single shared-memory button: only RoomModeBar ec-room-mem-btn remains; duplicate ec-group-mem-btn removed; topbar + Remember entry preserved', (pageJs.match(/ec-room-mem-btn/g) || []).length === 1 && src.indexOf('ec-group-mem-btn') === -1 && pageJs.indexOf('sharedMemoryAction: h(\'button\'') >= 0 && pageJs.indexOf("key: 'room-memory'") >= 0 && workspaceJs.indexOf('const openRemember = function (msg) {') >= 0 && workspaceJs.indexOf('setRememberSeed({') >= 0 && workspaceJs.indexOf('setMemOpen(true)') >= 0)
check('v18 memory drawer pinned hint + Skill 3-line light-index preset: scope global, kind note, pinned true, 3-line skeleton + warning not to paste full SKILL.md', src.indexOf("groupMemoryPinnedEditor: '置顶（常驻生效）'") >= 0 && src.indexOf('groupMemoryPinnedHint') >= 0 && memoryJs.indexOf('ec-group-memory-pinned-hint') >= 0 && memoryJs.indexOf('const applySkillTemplate = function () {') >= 0 && memoryJs.indexOf("scope: 'global', kind: 'note', pinned: true,") >= 0 && memoryJs.indexOf('技能名：<name>') >= 0 && memoryJs.indexOf('适用场景：<何时触发>') >= 0 && memoryJs.indexOf('入口路径：<SKILL.md 绝对或工作区路径>') >= 0 && memoryJs.indexOf('groupMemorySkillTemplateHint') >= 0 && src.indexOf('不要贴入整篇 SKILL.md') >= 0 && memoryJs.indexOf('applySkillTemplate') >= 0)
check('v18 message handoff card: validates target enabled + task/report limits, renders compact card with go/fill buttons, running disables go, fill adds @name and handoff text', src.indexOf('function groupHandoffTarget(group, handoff)') >= 0 && src.indexOf('function groupHandoffInstruction(handoff)') >= 0 && src.indexOf('function GroupHandoffCard(props)') >= 0 && src.indexOf("'data-handoff-to': info.to") >= 0 && src.indexOf('groupHandoffSuggestion') >= 0 && src.indexOf('groupHandoffReport') >= 0 && src.indexOf('groupHandoffGo') >= 0 && src.indexOf('groupHandoffFill') >= 0 && src.indexOf('disabled: busy || running') >= 0 && src.indexOf("'@' + (name || info.to) + ' ' + groupHandoffInstruction(info)") >= 0 && src.indexOf('groupHandoffTarget(props.group, msg.handoff)') >= 0)
check('handoff actions post source ids to Host, no automatic send on render', workspaceJs.includes("props.onCardAction('trigger'") && workspaceJs.includes("props.onCardAction('cancel-auto'") && !workspaceJs.includes('handoffOverride') && !src.slice(src.indexOf('function GroupHandoffCard'), src.indexOf('function GroupMessageItem')).includes('useEffect'))
check('auto handoff settings, receipt and cancellation', ['autoHandoff: src.autoHandoff === true', 'autoHandoffMaxHops: src.autoHandoffMaxHops', 'card.dueAt', 'msg.handoffRecord', 'checking_quota', '/api/group/handoff/cancel-auto', '/api/group/handoff/trigger'].every(k => src.includes(k)))
check('v20 Phase 1b run-card DM jump & approval jump: groupMemberDmEmployee + openGroupMemberDm wired to running/needs_user/DM-busy cards without requiring hubSessionId', src.indexOf('function groupMemberDmEmployee(member, meta)') >= 0 && pageJs.indexOf('const openGroupMemberDm = function (employeeId)') >= 0 && pageJs.indexOf('onOpenMemberDm: openGroupMemberDm') >= 0 && groupJs.indexOf("className: 'ec-link ec-group-open-dm'") >= 0 && groupJs.indexOf("t('groupOpenMemberDm')") >= 0 && groupJs.indexOf("t('groupOpenInDmApproval')") >= 0)
check('v20 Phase 1b Gemini DM sync-header fold: parseGroupSyncPrompt parses templates A/B/D and GeminiTurnBlock folds header into compact toggle with clean body & clean retry text', src.indexOf('function parseGroupSyncPrompt(rawText)') >= 0 && src.indexOf("text.indexOf('[群聊整合]') === 0") >= 0 && src.indexOf("className: 'ec-sync-fold-btn'") >= 0 && src.indexOf("className: 'ec-sync-fold-body'") >= 0 && src.indexOf('const retryUserText = parsedSync && parsedSync.body ? parsedSync.body : rawUserText') >= 0)
check('v20 Phase 2 on-demand DM progress hook: GROUP_DM_PROGRESS_URL + useGroupDmProgress has no timer polling, supports refresh=1, triggers on activeRunIds completion', src.indexOf("const GROUP_DM_PROGRESS_URL = '/agy-panel/api/group/dm-progress'") >= 0 && src.indexOf('function useGroupDmProgress(active, groupId, anchorSessionId, refreshTrigger)') >= 0 && src.slice(src.indexOf('function useGroupDmProgress('), src.indexOf('function useRoomsSnapshot(')).indexOf('setTimeout') === -1 && src.slice(src.indexOf('function useGroupDmProgress('), src.indexOf('function useRoomsSnapshot(')).indexOf('setInterval') === -1 && src.indexOf("if (forceRefresh) query.push('refresh=1')") >= 0 && pageJs.indexOf('const dmProgressState = useGroupDmProgress(groupMode, selectedGroupId, dmProgressAnchor, dmProgressTrigger)') >= 0 && pageJs.indexOf('dmProgress: dmProgressState, onRefreshDmProgress: dmProgressState.refresh') >= 0 && pageJs.indexOf('prevGroupActiveRunIdsRef') >= 0)
check('v20 Phase 2 DM progress UI & i18n: GroupDmProgressSection/Card render collapsible turns, partial notice, DM jump, and bilingual zh/en keys', src.indexOf('function GroupDmProgressCard(props)') >= 0 && src.indexOf('function GroupDmProgressSection(props)') >= 0 && src.indexOf("className: 'ec-dm-progress-toggle'") >= 0 && src.indexOf("className: 'ec-dm-progress-partial'") >= 0 && workspaceJs.indexOf('h(GroupDmProgressSection,') >= 0 && ['groupDmProgressTitle', 'groupDmProgressRefresh', 'groupDmProgressRefreshing', 'groupDmProgressPartial', 'groupDmProgressTurns', 'groupDmProgressRunning', 'groupDmProgressExpand', 'groupDmProgressCollapse', 'groupDmProgressQ', 'groupDmProgressA'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }))
check('v21 parallel runs & single-run cancel: groupActiveRunsOf/groupActiveBusyMembers, multi-card rendering, per-run cancel button & optional run_id payload', src.indexOf('function groupActiveRunsOf(group)') >= 0 && src.indexOf('function groupActiveBusyMembers(activeRuns)') >= 0 && workspaceJs.indexOf('activeRuns.forEach(function (aRun)') >= 0 && groupJs.indexOf("className: 'ec-link ec-group-run-cancel'") >= 0 && pageJs.indexOf("if (typeof runId === 'string' && runId) body.run_id = runId") >= 0)
check('v21 effort enhancement & Gemini/unlimited defaults: report/md preview rule, handoff effort badge, Gemini default synthesisExecutor & unlimited default timeout', src.indexOf('function groupNormalizeEffortChoice(value)') >= 0 && src.indexOf('const GROUP_EFFORT_REPORT_DIR_RE = /docs[\\\\/]reports\\b/i') >= 0 && src.indexOf("className: 'ec-group-handoff-effort'") >= 0 && src.indexOf("synthesisExecutor: executorValue(g.synthesisExecutor, 'gemini')") >= 0 && src.indexOf('memberTimeoutUnlimited: g.memberTimeoutSec === null || g.memberTimeoutSec === undefined') >= 0 && ['groupEffortReasonReport', 'groupEffortReasonExplicitHigh', 'groupEffortReasonExplicitNormal', 'groupRunCancelBtn', 'groupHandoffEffortHigh', 'groupHandoffEffortNormal'].every(function (k) { return gZhBlock.indexOf('      ' + k + ": '") >= 0 && gEnBlock.indexOf('      ' + k + ": '") >= 0 }))

// --- v22 ChatGPT (Codex) employee: private chat, group mentions, peak/quota routing ---
const codexJs = src.slice(src.indexOf('function normalizeCodexModels('), src.indexOf('function GeminiWorkspace('))
const codexCssStart = css.indexOf('/* ==== v22 ChatGPT (Codex) employee + peak/quota routing ==== */')
const codexCss = codexCssStart >= 0 ? css.slice(codexCssStart) : ''
check('v22 codex endpoints + constants: snapshot/models/quota/send/cancel/reset exact URLs; fixed effort/sandbox enums; default sandbox workspace-write; 2s running poll / 30s quota poll',
  [['CODEX_SNAPSHOT_URL', '/agy-panel/api/codex/snapshot'], ['CODEX_MODELS_URL', '/agy-panel/api/codex/models'], ['CODEX_QUOTA_URL', '/agy-panel/api/codex/quota'], ['CODEX_SEND_URL', '/agy-panel/api/codex/send'], ['CODEX_CANCEL_URL', '/agy-panel/api/codex/cancel'], ['CODEX_RESET_URL', '/agy-panel/api/codex/reset']].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 })
  && src.indexOf("const CODEX_SANDBOX_MODES = ['read-only', 'workspace-write', 'danger-full-access']") >= 0
  && src.indexOf("const CODEX_DEFAULT_SANDBOX = 'workspace-write'") >= 0
  && src.indexOf("const CODEX_EFFORT_VALUES = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent']") >= 0
  && src.indexOf("const CODEX_EFFORT_FALLBACK = ['low', 'medium', 'high']") >= 0
  && /const CODEX_POLL_RUNNING_MS = 2000/.test(src) && /const CODEX_QUOTA_POLL_MS = 30000/.test(src)
  && codexJs.indexOf('setInterval') === -1)
const codexEmployeesBlock = src.slice(src.indexOf('const EMPLOYEES = ['), src.indexOf('const STARTERS ='))
check('v22 room mode + employee mapping: dm:codex in normalizeRoomMode/roomModeToEmployee/roomModeFromState/readStoredEmployee/switchEmployee/openGroupMemberDm; ChatGPT roster uses host codex avatar (initial C fallback kept); keepIds includes ChatGPT bindings',
  src.indexOf("return /^(?:group|dm:(?:deepseek|gemini|intranet|codex))$/.test(s) ? s : ''") >= 0
  && src.indexOf("(employee === 'gemini' || employee === 'intranet' || employee === 'codex' ? employee : 'deepseek')") >= 0
  && src.indexOf("v === 'gemini' || v === 'deepseek' || v === 'intranet' || v === 'codex' ? v : 'deepseek'") >= 0
  && codexEmployeesBlock.indexOf("{ id: 'codex', name: 'ChatGPT', initial: 'C', avatar: '/agy-panel/avatar/codex.png', accent: 'var(--dsw-alias-brand-primary)' }") >= 0
  && /id: 'codex', name: 'ChatGPT'[^}\n]*avatar: '\/agy-panel\/avatar\/codex\.png'/.test(codexEmployeesBlock)
  && pageJs.indexOf("id !== 'gemini' && id !== 'deepseek' && id !== 'intranet' && id !== 'codex'") >= 0
  && pageJs.indexOf("employeeId === 'gemini' || employeeId === 'deepseek' || employeeId === 'intranet' || employeeId === 'codex'") >= 0
  && src.indexOf('const knownCodexBindings = new Map()') >= 0 && src.indexOf('function rememberCodexBinding(sessionId, bound)') >= 0
  && pageJs.indexOf('knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0
  && pageJs.indexOf('if (rememberCodexBinding(selectedId, codexSnap.data.bound === true)) setCodexBindingsVersion(function (v) { return v + 1 })') >= 0
  && pageJs.indexOf('codexQuota: codexQuotaState.error ? null : codexQuotaState.data,') >= 0 && pageJs.indexOf('codexSnapshot: codexSnap.data,') >= 0)
check('v22 RoomModeBar: DeepSeek/Gemini/ChatGPT/出差 DS order, ChatGPT status dot driven by quota/snapshot (neutral when unknown), accessible title/aria, spinner + shared memory kept',
  src.indexOf("const ids = ['deepseek', 'gemini', 'codex']") >= 0 && src.indexOf("if (props.healthAvailable) ids.push('intranet')") >= 0
  && src.indexOf('const codexStatus = props.codexStatus || codexTabStatus(props.codexQuota, props.codexSnapshot)') >= 0
  && src.indexOf("items.push({ key: 'dm:codex', label: emp.name, title: emp.name + ' · ' + codexStatusLabel, codexStatus: codexStatus })") >= 0
  && src.indexOf("it.codexStatus ? h(PanelStatusDot, { t: t, codex: true, level: it.codexStatus.level, label: codexStatusLabel }) : null") >= 0
  && src.indexOf('function CodexStatusDot(props)') >= 0
  && src.indexOf("className: 'ec-codex-dot ec-codex-dot--' + level") >= 0
  && src.indexOf("'data-panel-status': level, 'data-codex-status': props.codex ? level : undefined") >= 0)
check('v22 CodexWorkspace/Composer: reuse native-aligned composer card/row/dock + stream columns + voice button; separate compact Codex components (no duplicated 800-line Gemini workspace)',
  ['function CodexWorkspace(', 'function CodexComposer(', 'function CodexStream(', 'function CodexTurnBlock(', 'function CodexEmpty(', 'function CodexStatsDock(', 'function CodexHeader(', 'function CodexStatusDot('].every(function (x) { return src.indexOf(x) >= 0 })
  && codexJs.indexOf("'ec-composer-wrap ec-native-composer ec-codex-composer'") >= 0
  && codexJs.indexOf("'ec-composer ec-native-card'") >= 0
  && codexJs.indexOf("'ec-composer-bottom ec-native-row'") >= 0
  && codexJs.indexOf("'ec-native-trailing'") >= 0
  && codexJs.indexOf("'ec-stream ec-codex-stream'") >= 0 && codexJs.indexOf("'ec-stream-inner'") >= 0
  && codexJs.indexOf('h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive })') >= 0
  && codexJs.indexOf("h(CodexStatsDock, { t: t, metrics: props.metrics, quota: props.quota })") >= 0
  && codexJs.indexOf("'data-native-composer': 'codex'") >= 0
  && src.indexOf('function GeminiWorkspace(props) {') >= 0 && codexJs.length < 60000)
check('v22 codex model seat: /api/codex/models load + display names/default option, effort from selected model supported_reasoning_levels (fallback low/medium/high), sandbox 3 options; switching sandbox shows 新开 ChatGPT 会话后生效',
  src.indexOf('const CODEX_MODELS_URL =') >= 0 && codexJs.indexOf('getJsonSameOrigin(CODEX_MODELS_URL)') >= 0
  && codexJs.indexOf('function normalizeCodexModels(json)') >= 0 && codexJs.indexOf('function codexEffortChoices(models, modelSlug)') >= 0
  && codexJs.indexOf('function codexDefaultEffort(models, modelSlug, snapshotEffort)') >= 0
  && codexJs.indexOf('return out.length ? out : CODEX_EFFORT_FALLBACK.slice()') >= 0
  && codexJs.indexOf("className: 'ec-model-select ec-native-model-select ec-codex-model-select'") >= 0
  && codexJs.indexOf("className: 'ec-model-select ec-codex-effort-select'") >= 0
  && codexJs.indexOf("className: 'ec-model-select ec-codex-sandbox-select'") >= 0
  && codexJs.indexOf("h('option', { key: '__default', value: '' }, t('codexModelDefault'))") >= 0
  && codexJs.indexOf("const sandboxHint = selectedSandbox !== (snapshotSandbox || CODEX_DEFAULT_SANDBOX)") >= 0
  && codexJs.indexOf("else if (props.sandboxHint === true) hint = h('span', { className: 'ec-codex-sandbox-hint', role: 'status' }, t('codexSandboxHint'))") >= 0
  && gZhBlock.indexOf("codexSandboxHint: '新开 ChatGPT 会话后生效'") >= 0 && gEnBlock.indexOf("codexSandboxHint: 'Takes effect in a new ChatGPT session'") >= 0)
check('v22 codex private handlers: POST /api/codex/send with postJson headers + {dsh_session_id,text,model?,effort?,sandbox}; clear draft only on same text; POST cancel/reset {dsh_session_id}; reset guarded while running; awaiting cleared on new turn',
  pageJs.indexOf('postJson(CODEX_SEND_URL, body)') >= 0
  && pageJs.indexOf("const body = { dsh_session_id: sid, text: text, sandbox: typeof opts.sandbox === 'string' && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX }") >= 0
  && pageJs.indexOf("if (typeof opts.model === 'string' && opts.model) body.model = opts.model") >= 0
  && pageJs.indexOf("if (typeof opts.effort === 'string' && opts.effort) body.effort = opts.effort") >= 0
  && pageJs.indexOf("if ((codexDraftsRef.current.get(sid) || '') === text) {") >= 0
  && pageJs.indexOf('postJson(CODEX_CANCEL_URL, { dsh_session_id: sid })') >= 0
  && pageJs.indexOf('postJson(CODEX_RESET_URL, { dsh_session_id: sid })') >= 0
  && pageJs.indexOf("if (codexRunningHere) {\n          setCodexActionError({ sessionId: sid, text: t('codexStopBeforeNew') })") >= 0
  && pageJs.indexOf('onSend: sendCodex, onStop: stopCodex, onReset: resetCodex') >= 0
  && pageJs.indexOf("setCodexAwaiting({ sessionId: sid, text: text, beforeCount: beforeCount, sentAt: sentAt })") >= 0
  && pageJs.indexOf("if (hasRunning || isNew || sameText) setCodexAwaiting(null)") >= 0
  && codexJs.indexOf("function codexErrorText(t, err, fallbackKey)") >= 0
  && ['CODEX_BUSY', 'INVALID_MODEL', 'INVALID_EFFORT', 'INVALID_SANDBOX', 'MESSAGE_TOO_LONG', 'CODEX_UNAVAILABLE', 'CODEX_FAILED', 'NO_ACTIVE_TURN'].every(function (c) { return codexJs.indexOf(c + ':') >= 0 })
  && pageJs.indexOf('text: codexErrorText(t, err, \'sendFailed\')') >= 0 && pageJs.indexOf('text: codexErrorText(t, err, \'stopFailed\')') >= 0 && pageJs.indexOf('text: codexErrorText(t, err, \'newFailed\')') >= 0)
check('v22 codex polling: snapshot fetched only in codex mode, 2s poll while running, stops completely when completed, reload()/AbortController/visibility cleanup; quota 30s poll + refresh=1; no setInterval',
  pageJs.indexOf("const codexSnap = useCodexSnapshot(selectedId, !!selectedId && !groupMode && effectiveEmployee === 'codex')") >= 0
  && pageJs.indexOf('const codexQuotaState = useCodexQuota(true)') >= 0
  && codexJs.indexOf('function useCodexSnapshot(dshSessionId, active)') >= 0
  && codexJs.indexOf('fetch(codexSnapshotUrl(key), init)') >= 0
  && codexJs.indexOf('if (codexIsRunningSnapshot(json)) schedule(CODEX_POLL_RUNNING_MS)') >= 0
  && codexJs.indexOf("controller = typeof AbortController !== 'undefined' ? new AbortController() : null") >= 0
  && codexJs.indexOf("document.addEventListener('visibilitychange', onVisibility)") >= 0
  && codexJs.indexOf('reload: function () { setNonce(function (n) { return n + 1 }) },') >= 0
  && codexJs.indexOf('function useCodexQuota(active)') >= 0
  && codexJs.indexOf("const url = CODEX_QUOTA_URL + (forceRef.current ? '?refresh=1' : '')") >= 0
  && codexJs.indexOf('timer = setTimeout(tick, CODEX_QUOTA_POLL_MS)') >= 0
  && codexJs.indexOf('setInterval') === -1)
check('v22 codex error safety: turn errors / API messages sanitized (paths, bearer tokens, sk-/opaque runs, token=...) before text-only React rendering; no HTML injection, no credential/accountId/localStorage access',
  codexJs.indexOf('function sanitizeCodexErrorText(value)') >= 0
  && codexJs.indexOf("'[path]'") >= 0 && codexJs.indexOf("'[redacted]'") >= 0
  && codexJs.indexOf('Bearer|Basic') >= 0 && codexJs.indexOf('[a-zA-Z0-9_-]{32,}') >= 0
  && codexJs.indexOf('token|api[_ -]?key|secret|password|authorization') >= 0
  && codexJs.indexOf('sanitizeCodexErrorText(turn.error)') >= 0 && codexJs.indexOf('String(turn.error)') === -1
  && !/dangerouslySetInnerHTML|innerHTML\s*=|document\.cookie|auth\.json|accountId|access_token|refresh_token/i.test(codexJs)
  && !/localStorage|sessionStorage/.test(codexJs)
  && /return s\.slice\(0, 240\)/.test(codexJs))
check('v22 codex stats dock: token stats only from latest completed turn usage (input/cached/output/reasoning, missing fields never invented) + quota summary 5h/week + reset time + unknown fallback',
  codexJs.indexOf('function codexTurnMetrics(turns)') >= 0
  && codexJs.indexOf("if (!turn || turn.status !== 'completed') continue") >= 0
  && codexJs.indexOf('cached: num(usage.cached_input_tokens)') >= 0 && codexJs.indexOf('output: num(usage.output_tokens)') >= 0 && codexJs.indexOf('reasoning: num(usage.reasoning_output_tokens)') >= 0
  && codexJs.indexOf('if (value === null || value === undefined) return') >= 0
  && codexJs.indexOf("addStat('input', 'codexUsageInput', m.input)") >= 0 && codexJs.indexOf("addStat('cached', 'codexUsageCached', m.cached)") >= 0 && codexJs.indexOf("addStat('output', 'codexUsageOutput', m.output)") >= 0 && codexJs.indexOf("addStat('reasoning', 'codexUsageReasoning', m.reasoning)") >= 0
  && codexJs.indexOf("t('codexQuotaFiveShort', { pct: formatCodexPct(quota.fiveH.remainingPct) })") >= 0
  && codexJs.indexOf("t('codexQuotaWeeklyShort', { pct: formatCodexPct(quota.weekly.remainingPct) })") >= 0
  && codexJs.indexOf("t('codexQuotaResetsShort', { five: fiveReset || '—', weekly: weekReset || '—' })") >= 0
  && codexJs.indexOf("let quotaText = t('codexQuotaUnknown')") >= 0
  && codexJs.indexOf('if (!json || typeof json !== \'object\' || json.ok !== true) return null') >= 0
  && codexJs.indexOf("if (typeof value !== 'number' || !Number.isFinite(value)) return '—'") >= 0)
check('v22 ChatGPT tab status helper: quota ok+available=ok, exhausted/logged-out=warn, probe failure + unknown/backend false snapshot=neutral; diag reports only codex_available/codex_logged_in/codex_quota_ok booleans',
  codexJs.indexOf('function codexTabStatus(quotaJson, snapshot)') >= 0
  && codexJs.indexOf("if (q.available === true) return { level: 'ok', key: 'codexStatusOk' }") >= 0
  && codexJs.indexOf("if (quota.code === 'cli-not-logged-in') return { level: 'warn', key: 'codexStatusLoggedOut' }") >= 0
  && codexJs.indexOf("if (s.codex_available === true) return { level: 'ok', key: 'codexStatusOk' }") >= 0
  && codexJs.indexOf("return { level: 'idle', key: 'codexStatusUnknown' }") >= 0
  && codexJs.indexOf('function codexDiagFlags(quotaJson, snapshot)') >= 0
  && codexJs.indexOf('return { available: available, loggedIn: loggedIn, quotaOk: quotaOk }') >= 0
  && pageJs.indexOf('codex_available: codexFlags.available,') >= 0 && pageJs.indexOf('codex_logged_in: codexFlags.loggedIn,') >= 0 && pageJs.indexOf('codex_quota_ok: codexFlags.quotaOk,') >= 0
  && pageJs.indexOf('const codexFlags = codexDiagFlags(codexQuotaState.data, codexSnap.data)') >= 0)
check('v22 group ChatGPT: model providers include codex; provider channel/label/avatar/DM/synthesis maps; mention aliases + lead triggers mirror group-store.js resolveRoute; candidates search includes aliases',
  src.indexOf("const GROUP_ACTIVE_MODEL_PROVIDERS = ['deepseek', 'gemini', 'codex']") >= 0
  && src.indexOf("if (provider === 'codex') return 'codex'") >= 0 && src.indexOf("if (provider === 'codex') return ['codex']") >= 0 && src.indexOf("if (provider === 'codex') return 'ChatGPT'") >= 0
  && src.indexOf("if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'") >= 0
  && src.indexOf("if ((meta && meta.provider === 'codex') || (member && (member.memberId === 'codex' || member.channel === 'codex'))) return 'codex'") >= 0
  && src.indexOf("provider === 'codex' ? 'ChatGPT'") >= 0
  && src.indexOf('function groupMemberMentionAliases(member)') >= 0 && src.indexOf("if (member.provider === 'codex') { push('gpt'); push('codex'); push('ChatGPT') }") >= 0
  && src.indexOf('function groupExplicitLeadMention(textStr, aliases)') >= 0 && src.indexOf('(?:请|麻烦)?') >= 0
  && src.indexOf("const leadHit = !atHit && groupExplicitLeadMention(textStr, aliases)") >= 0
  && src.indexOf("if (leadMentioned.length > 0) routeReason.push('显式点名 ' + leadMentioned.map(mentionNameOf).join('、'))") >= 0
  && src.indexOf("search: (insert + ' ' + groupMemberMentionAliases(m).join(' ')).toLowerCase(),") >= 0
  && (function () {
    const storeSrc = fs.readFileSync(path.join(here, '..', 'group-store.js'), 'utf8')
    const aliasBlock = (storeSrc.match(/const PROVIDER_MENTION_ALIASES[\s\S]{0,220}/) || [''])[0]
    return storeSrc.indexOf('matchesExplicitLeadMention') >= 0 && aliasBlock.indexOf("'gpt'") >= 0 && aliasBlock.indexOf("'codex'") >= 0 && aliasBlock.indexOf("'ChatGPT'") >= 0
  })())
check('v22 group ChatGPT UI: @mention highlight (lossless CollapsibleText mentionMembers), mention menu candidates, manual chips/seat via model members, handoff target, member card meta fallback, channel badge; run pill + message header show backend routeReason',
  src.indexOf('function groupMentionSegments(text, members)') >= 0
  && src.indexOf("content = segs.map(function (seg, i) {") >= 0 && src.indexOf("className: 'ec-group-mention'") >= 0
  && src.indexOf("h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [] })") >= 0
  && src.indexOf("const msgRouteText = msgRun ? groupRouteReasonArray(msgRun.routeReason).join('；') : ''") >= 0
  && src.indexOf("msgRouteText ? h('span', { className: 'ec-group-msg-route'") >= 0
  && src.indexOf("h(GroupRunPill, { t: t, status: run.status || 'queued', reason: routeText || undefined })") >= 0
  && src.indexOf("title: reason || undefined, 'data-route-reason': reason || undefined,") >= 0
  && src.indexOf("if (channel === 'codex') return t('groupChannelCodex')") >= 0
  && src.indexOf("return !!meta || m.memberId === 'deepseek' || m.memberId === 'gemini' || m.memberId === 'codex'") >= 0
  && src.indexOf("provider: member.memberId === 'gemini' ? 'gemini' : (member.memberId === 'codex' ? 'codex' : 'deepseek'),") >= 0
  && src.indexOf("displayName: member.memberId === 'codex' ? 'ChatGPT' : (member.memberId || ''),") >= 0
  && src.indexOf('function GroupHandoffCard(props)') >= 0 && src.indexOf('groupHandoffTarget(props.group, msg.handoff)') >= 0)
check('v22 group peak routing distribution: peakCodingRouting default ON in form + payload + reset fallback; toggle/hint/status box; live useCodexQuota + peak/suggestion rows; neutral failure copy',
  distributionJs.indexOf('peakCodingRouting: g.peakCodingRouting !== false,') >= 0
  && distributionJs.indexOf('peakCodingRouting: src.peakCodingRouting !== false,') >= 0
  && distributionJs.indexOf('peakCodingRouting: true,') >= 0
  && distributionJs.indexOf("'data-peak-coding-toggle': '1'") >= 0
  && distributionJs.indexOf("t('groupDistPeakCoding')") >= 0 && distributionJs.indexOf("t('groupDistPeakCodingHint')") >= 0
  && distributionJs.indexOf('const peakQuotaHook = useCodexQuota(!!props.open)') >= 0 && distributionJs.indexOf('const peakQuota = normalizeCodexQuota(peakQuotaHook.data)') >= 0
  && distributionJs.indexOf("t('groupDistPeakLabel')") >= 0 && distributionJs.indexOf("t('groupDistPeakSuggestionLabel')") >= 0
  && distributionJs.indexOf("sug.memberId === 'codex' ? 'ChatGPT' : 'DeepSeek'") >= 0
  && distributionJs.indexOf("t(loading ? 'groupDistPeakLoading' : 'groupDistPeakUnknown')") >= 0
  && distributionJs.indexOf("t('groupDistPeakOff')") >= 0
  && distributionJs.indexOf('peakQuotaHook.refresh(true)') >= 0
  && distributionJs.indexOf('toneMode') === -1 && distributionJs.indexOf('clarifyBeforeStart') === -1 && distributionJs.indexOf('hubSessionId:') === -1)
const v22KeyRe = /^ {6}((?:codex|groupDistPeak)[A-Za-z0-9_]*|groupChannelCodex):/gm
const zhV22Keys = new Set([...gZhBlock.matchAll(v22KeyRe)].map(function (m) { return m[1] }))
const enV22Keys = new Set([...gEnBlock.matchAll(v22KeyRe)].map(function (m) { return m[1] }))
check('v22 locale: every new codex*/groupDistPeak*/groupChannelCodex key exists in BOTH zhNative and enBase (identical key sets, no key fallback; sandbox hint zh/en present)', zhV22Keys.size >= 60 && [...zhV22Keys].every(function (k) { return enV22Keys.has(k) }) && [...enV22Keys].every(function (k) { return zhV22Keys.has(k) }) && ['codexSandboxHint', 'codexComposerPlaceholder', 'codexQuotaUnknown', 'codexErrBusy', 'codexStatusUnknown', 'groupDistPeakCoding', 'groupDistPeakCodingHint', 'groupDistPeakStatusTitle', 'groupDistPeakUnknown', 'groupDistPeakOff', 'groupChannelCodex'].every(function (k) { return zhV22Keys.has(k) && enV22Keys.has(k) }) && gEnBlock.indexOf("groupDistPeakCoding: 'Pick the lead coding model") >= 0, zhV22Keys.size + ' zh / ' + enV22Keys.size + ' en keys')
check('v22 CSS: all new ChatGPT/mention/peak-routing classes have rules; only theme tokens (no hex); composer/seat/dock/dot/route/peak styles defined in the v22 block', codexCss.length > 0
  && ['ec-codex', 'ec-codex-stream', 'ec-codex-composer', 'ec-codex-seat', 'ec-codex-model-select', 'ec-codex-effort-select', 'ec-codex-sandbox-select', 'ec-codex-sandbox-hint', 'ec-codex-dot', 'ec-codex-dot--ok', 'ec-codex-dot--warn', 'ec-codex-dot--idle', 'ec-codex-dock', 'ec-codex-stat', 'ec-codex-stat-label', 'ec-codex-stat-val', 'ec-codex-stat--empty', 'ec-codex-quota-pill', 'ec-codex-quota-pill--empty', 'ec-codex-reset-btn', 'ec-group-mention', 'ec-group-msg-route', 'ec-group-run-pill-reason', 'ec-group-peak-box', 'ec-group-peak-row', 'ec-group-peak-row--unknown', 'ec-group-peak-row--sug', 'ec-group-peak-label', 'ec-group-peak-value', 'ec-group-peak-value--codex', 'ec-group-peak-reason', 'ec-group-peak-hint'].every(function (c) { return new RegExp('\\.' + c + '(?![a-z0-9-])').test(codexCss) })
  && codexCss.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(codexCss) && !/(?:rgba?|hsla?)\s*\(/i.test(codexCss)
  && src.indexOf('/* ==== v22 ChatGPT (Codex) employee + peak/quota routing ==== */') >= 0)
check('v22 locale JSON meta: both locale/zh.json and locale/en.json parse, stay BOM-free and mention the ChatGPT employee (manifest metadata only)', (function () {
  const zhPath = path.join(here, '..', 'locale', 'zh.json'); const enPath = path.join(here, '..', 'locale', 'en.json')
  const zb = fs.readFileSync(zhPath); const eb = fs.readFileSync(enPath)
  const noBom = function (b) { return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) }
  try {
    const zj = JSON.parse(zb.toString('utf8')); const ej = JSON.parse(eb.toString('utf8'))
    return noBom(zb) && noBom(eb) && typeof zj.meta.description === 'string' && zj.meta.description.indexOf('ChatGPT') >= 0 && typeof ej.meta.description === 'string' && ej.meta.description.indexOf('ChatGPT') >= 0 && zj.meta.title === 'AI们' && ej.meta.title === 'AI Team'
  } catch (e) { return false }
})())
check('v22 BOM red line: client.js, client-check.mjs and client-smoke.mjs are UTF-8 without BOM', (function () {
  const noBom = function (p) { const b = fs.readFileSync(p); return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) }
  return noBom(file) && noBom(path.join(here, 'client-check.mjs')) && noBom(path.join(here, 'client-smoke.mjs'))
})())
// --- v22 polish: ChatGPT avatar + default model gpt-6.3-astra ---
check('v22 polish default model: CODEX_DEFAULT_MODEL=gpt-6.3-astra with GPT-6.3-Astra fallback label; empty snapshot.model defaults the seat; 默认模型 option kept; synthetic option keeps select value valid when the API list omits the slug',
  src.indexOf("const CODEX_DEFAULT_MODEL = 'gpt-6.3-astra'") >= 0 && src.indexOf("const CODEX_DEFAULT_MODEL_LABEL = 'GPT-6.3-Astra'") >= 0
  && codexJs.indexOf('if (slug === CODEX_DEFAULT_MODEL) return CODEX_DEFAULT_MODEL_LABEL') >= 0
  && codexJs.indexOf('const selectedModel = modelTouched ? modelChoice : (modelChoice || snapshotModel || CODEX_DEFAULT_MODEL)') >= 0
  && codexJs.indexOf("h('option', { key: '__default', value: '' }, t('codexModelDefault'))") >= 0
  && codexJs.indexOf('if (!models.some(function (m) { return m && m.slug === CODEX_DEFAULT_MODEL })) {') >= 0
  && codexJs.indexOf('pushModelOption(CODEX_DEFAULT_MODEL, CODEX_DEFAULT_MODEL_LABEL)') >= 0
  && codexJs.indexOf('if (props.model) pushModelOption(props.model)') >= 0
  && codexJs.indexOf("const modelLabel = selectedModel ? (codexModelDisplay(models, selectedModel) || selectedModel) : t('codexModelDefault')") >= 0
  && codexJs.indexOf("onModelChange: onModelChange, onEffortChange: onEffortChange, onSandboxChange: onSandboxChange,") >= 0
  && codexJs.indexOf("props.onSend({ text: draft, model: props.model || '', effort: props.effort || '', sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX })") >= 0)
check('v22 polish ChatGPT avatar: codex surfaces go through Avatar kind=codex using the Host route /agy-panel/avatar/codex.png (initial C fallback kept), no new external resource',
  src.indexOf("avatar: '/agy-panel/avatar/codex.png'") >= 0
  && codexJs.indexOf("h(Avatar, { kind: 'codex', size: 28, alt: 'ChatGPT' })") >= 0
  && codexJs.indexOf("h(Avatar, { kind: 'codex', size: 64, alt: 'ChatGPT' })") >= 0
  && codexJs.indexOf("employee: 'codex'") >= 0
  && src.indexOf("if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'") >= 0
  && src.indexOf("h(Avatar, { kind: groupMemberAvatarKind(m), size: 20, alt: m.displayName || m.id })") >= 0
  && src.indexOf("h(Avatar, { kind: groupMemberAvatarKind(meta), size: 26, alt: meta.displayName || memberId })") >= 0
  && codexEmployeesBlock.indexOf("initial: 'C'") >= 0)
// --- v22 unified private-panel status dot (DeepSeek / Gemini / ChatGPT) ---
check('v22 unified panel status dot: PanelStatusDot reuses ec-codex-dot (green idle / pulsing busy / warn / error) in DeepSeek, Gemini and ChatGPT headers + legacy DeepSeek card; visible 空闲/工作中/思考中/回复中 text pills removed from headers; busy CSS/keyframes and codexIdle zh/en present',
  src.indexOf('function PanelStatusDot(props)') >= 0
  && src.indexOf("'data-panel-status': level") >= 0
  && src.indexOf("statusPill: h(PanelStatusDot, { t: t, level: running ? 'busy' : props.status?.level || 'idle', labelKey: running ? 'codexRunning' : props.status?.key || 'codexIdle' })") >= 0
  && src.indexOf("statusPill: h(PanelStatusDot, { t: t, level: dsStatus.level === 'busy' ? 'busy' : dsStatus.level === 'warn' ? 'warn' : 'ok', labelKey: dsStatus.key || 'dsIdle' })") >= 0
  && src.indexOf("labelKey: status && status.state === 'tool' ? 'gsTool' : (status && status.state === 'thinking' ? 'gsThinking' : (status && status.state === 'failed' ? 'gsFailed' : 'gsIdle')),") >= 0
  && src.indexOf("h(PanelStatusDot, { t: t, level: dsStatus.level === 'busy' ? 'busy' : dsStatus.level === 'warn' ? 'warn' : 'ok', labelKey: dsStatus.key || 'dsIdle' })") >= 0
  && src.indexOf("statusPill: running ? h('span', { className: 'ec-pill ec-pill--running' }") === -1
  && src.indexOf('statusPill: h(DeepSeekStatePill') === -1
  && src.indexOf('statusPill: status ? h(GeminiStatePill') === -1
  && css.indexOf('.ec-codex-dot--busy{background:var(--dsw-alias-state-business-primary);animation:ec-dot-pulse 1.1s ease-in-out infinite}') >= 0
  && css.indexOf('@keyframes ec-dot-pulse{0%,100%{opacity:1}50%{opacity:.3}}') >= 0
  && css.indexOf('.ec-codex-dot--busy{animation:none}') >= 0
  && src.indexOf("codexIdle: '空闲'") >= 0 && src.indexOf("codexIdle: 'Idle'") >= 0
  && src.indexOf("deepseekStatus: statusFor('deepseek'),") >= 0 && src.indexOf("geminiStatus: statusFor('gemini'),") >= 0
  && src.indexOf("else if (emp.id === 'deepseek') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (deepseekStatus && deepseekStatus.label ? ' · ' + deepseekStatus.label : ''), panelStatus: deepseekStatus })") >= 0
  && src.indexOf("else if (emp.id === 'gemini') items.push({ key: 'dm:' + emp.id, label: emp.name, title: emp.name + (geminiStatus && geminiStatus.label ? ' · ' + geminiStatus.label : ''), panelStatus: geminiStatus })") >= 0
  && src.indexOf("it.panelStatus ? h(PanelStatusDot, { t: t, level: it.panelStatus.level === 'idle' && it.key !== 'dm:intranet' ? 'ok' : it.panelStatus.level, label: it.panelStatus.label }) : null") >= 0)
check('v23 status summary and independent draft persistence', src.includes('/api/rooms/status-summary?anchor=') && src.includes('setTimeout(poll, 2000)') && src.includes('ec.drafts.v1') && src.includes('entries.size > 40') && src.includes('groupDrafts.get(gid) === text'))
console.log(results.join('\n'))
console.log('\n' + (failed ? 'FAILED ' + failed + ' check(s)' : 'ALL CHECKS PASSED') + ' (' + results.length + ' checks)')
process.exit(failed ? 1 : 0)
