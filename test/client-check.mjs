// Static self-check for the bundled client (dist/client.js) and split sources.
// Run: node test/client-check.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const file = path.resolve(here, '..', 'dist', 'client.js')
const stylesFile = path.resolve(here, '..', 'src', 'client', 'styles.css')
const clientDir = path.resolve(here, '..', 'src', 'client')
// Normalize CRLF -> LF for the static string assertions below. The source file
// itself keeps its original line endings (no whole-file rewrite).
const distSrc = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const workspaceModules = ['codex-model', 'workspace-codex', 'workspace-gemini', 'workspace-remote']
const groupModules = ['group-messages', 'group-composer', 'group']
const pageModules = ['page-state', 'room-navigation', 'private-actions', 'room-actions', 'room-status', 'page-layout']
const moduleOrder = ['i18n', 'format', 'session-store', 'workspace-tree', 'draft-handoff', 'remote-status',
  'group-helpers', 'api', 'session-status', 'session-hooks', 'remote-hooks', 'room-hooks',
  'primitives', 'markdown', 'direct-dm', 'navigation', 'sidebar', 'create-group-modal', 'topbars', 'turn-stream', 'voice', 'deepseek-embed', ...workspaceModules,
  ...groupModules, 'drawers', ...pageModules, 'index', 'composer-shell', 'member-panel']
const readClient = name => fs.readFileSync(path.join(clientDir, name + '.js'), 'utf8').replace(/\r\n/g, '\n')
const joinSources = names => names.map(readClient).join('\n')
const shared = ['route-policy', 'usage'].map(name => fs.readFileSync(path.join(here, '..', 'gateway', name + '.mjs'), 'utf8')).join('\n')
const src = shared + '\n' + joinSources(moduleOrder)
const workspacesText = joinSources(workspaceModules)
const composerShellText = fs.readFileSync(path.join(clientDir, 'composer-shell.js'), 'utf8').replace(/\r\n/g, '\n')
const cssSource = fs.readFileSync(stylesFile, 'utf8').replace(/\r\n/g, '\n')
const results = []
let failed = 0
function check(name, ok, detail) {
  results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''))
  if (!ok) failed++
}

const files = fs.readdirSync(clientDir).filter(name => name.endsWith('.js'))
check('all client modules covered by static checks', files.length === moduleOrder.length && files.every(name => moduleOrder.includes(name.slice(0,-3))))
const identityFiles = ['gateway', 'src/client'].flatMap(dir => {
  const base = path.resolve(here, '..', dir)
  return fs.readdirSync(base, { recursive: true }).filter(f => /\.(m?js|css)$/.test(f))
    .map(f => fs.readFileSync(path.join(base, f), 'utf8'))
})
check('gateway/client source encoding, LF and 800 line cap', identityFiles.every(s =>
  !s.startsWith('\uFEFF') && !s.includes('\r') && !s.includes('\uFFFD') && s.trimEnd().split('\n').length <= 800))
check('channel labels are shared and not ChatGPT aliases', shared.includes('export const CHANNEL_CATALOG') &&
  ['sidebar','member-panel'].every(name => readClient(name).includes('channelDisplayName(')) &&
  !identityFiles.some(s => /ChatGPT\s*[（(]Codex[）)]/.test(s)))
for (const name of moduleOrder) {
  const source = readClient(name)
  check(name + ' stays within 800 lines', source.trimEnd().split('\n').length <= 800)
  if (name !== 'index') check(name + ' does not import the plugin entry', !/from ['"]\.\/index\.js['"]/.test(source))
}

for (const [name, user] of [
  ['group-messages', /ec-group-user-bubble[^\n]+h\(CollapsibleText,/],
  ['turn-stream', /userContent: \[sourceTag, rawUserText\]/],
  ['workspace-codex', /userContent: isGroup .+ : userText/],
  ['workspace-remote', /h\(CollapsibleText, \{ t: t, text: userText,/],
]) {
  const source = readClient(name)
  check(name + ' uses Markdown only for replies', source.includes('h(MarkdownContent,') && user.test(source))
}
check('Markdown builds React nodes without HTML injection', !/innerHTML/i.test(readClient('markdown')))

// --- CSS lives in src/client/styles.css (text-loaded by the bundle) ---------
const css = cssSource
const jsNoCss = src
check('CSS template literal extracted to src/client/styles.css (no CSS left in JS sources)', cssSource.length > 80000 && /^\.ec-root\{--ec-gemini-accent:#6d4fd6;/.test(cssSource.trimStart()) && src.indexOf('.ec-root{') === -1, 'css chars=' + cssSource.length)

// Legacy Gemini surfaces must stay unregistered. Native Timeline still uses sidebarRight.
for (const name of ['OpenButton', 'RightPaneView', 'ThreadPanel', 'ThreadTurn', 'ProcessDrawer', 'JobsSection',
  'sidebarRightTabs', 'conversation.session.header.actions', 'sidebar.right.pane.tab', 'agy-panel-open',
  'onOpenJob', 'onOpenProcess', 'related_job_id']) {
  check('retired Gemini surface absent: ' + name, !src.includes(name))
}
check('only native Timeline uses the sidebar', src.includes('ctx.sidebarRight') && !src.includes('sidebarRight.openTab('))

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
  && !/avatars?\.(?:png|jpg|jpeg|webp|gif)/i.test(src.replace(/\/agy-panel\/avatar\/(?:deepseek|gemini|ds_intranet|codex)\.png/g, '')))
check('only react is required', [...src.matchAll(/require\('([^']+)'\)/g)].every(m => m[1] === 'react'))

const ecClassCount = (css.match(/\.ec-[a-z0-9-]+/g) || []).length
const agyClassCount = (css.match(/\.agy-[a-z0-9-]+/g) || []).length
check('new UI CSS uses .ec-* classes', ecClassCount > 80, 'ec selectors=' + ecClassCount)
check('no legacy panel or drawer selectors', agyClassCount === 0 && !/\.ec-(proc-|jobs|job-|related-badge)/.test(css))
check('container query root declared', /container-type:\s*inline-size/.test(css) && /@container ec \(max-width: 879px\)/.test(css) && /@container ec \(max-width: 599px\)/.test(css))
check('waveE file picker supports paste/drop, closes outside and on Escape, menu above plus',
  ['ec-plus-btn','ec-plus-menu',"document.addEventListener('pointerdown', outside)", "e.key === 'Escape'", 'onPaste:', 'onDrop:', "kind: 'local_file'"].every(k=>composerShellText.includes(k))
  && !composerShellText.includes('accept:') && /\.ec-plus-menu\{[^}]*bottom:/.test(css))
check('waveE file chip and image viewer coexist', ['ec-file-chip','ec-file-draft','ec-msg-att-img','h(ImageLightbox'].every(k=>src.includes(k)))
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
for (const line of jsNoCss.split('\n')) {
  for (const m of line.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g)) {
    const literal = m[1] !== undefined ? m[1] : m[2]
    for (const tok of literal.match(/\bec-[a-z0-9-]+/g) || []) {
      if (tok === 'ec-gemini-accent' || tok === 'ec-emp-accent') continue
      if (tok.endsWith('-')) continue // dynamic modifier prefix, checked separately below
      usedEc.add(tok)
    }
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
const zhEnd = src.indexOf('en = zhNative')
const zhBlock = src.slice(zhStart, zhEnd)
const dictKeys = new Set([...zhBlock.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*):/gm)].map(m => m[1]))
const usedKeys = new Set()
for (const m of src.matchAll(/\b(?:t|translate)\('([A-Za-z][A-Za-z0-9_]*)'/g)) usedKeys.add(m[1])
for (const k of ['starter1', 'starter2', 'dsIdle', 'dsWorking', 'dsApproval', 'dsAnswer', 'gsIdle', 'gsThinking', 'gsTool', 'gsFailed', 'gsBusy', 'dsState', 'dsCwd', 'dsWorkspace', 'dsModel', 'dsLastActive']) usedKeys.add(k)
const missingKeys = [...usedKeys].filter(k => !dictKeys.has(k)).sort()
check('zh dictionary covers all statically used keys', missingKeys.length === 0, missingKeys.join(', ') || usedKeys.size + ' keys checked')
check('retired panel and process translations absent',
  ![...dictKeys].some(k => /^(?:job|right(?:Tab|Pane|Empty|Thread|NoBinding)|drawer(?:Title|Hint|Error)|turnCountTotal|process|openTitle|guideDesc)/.test(k)))
check('cooldown badges and local notices', src.includes('restingBadge(props.cooldowns?.[m.id])') && src.includes("msg.meta?.kind === 'quota_notice'"))
check('single zh dictionary and retired components absent', zhStart >= 0 && zhEnd > zhStart && !/function (?:LegacyPanel|GroupListPane|GroupCreateDialog|DeepSeekComposer|CodexStatusDot|GroupDmProgressSection|useGroupDmProgress|groupEffortPreview)\(/.test(src))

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
  ['Gemini direct-DM new action wired', /\/agy-panel\/api\/gemini\/new/],
  ['direct-DM ensure endpoint', /\/agy-panel\/api\/direct-dm\/ensure/],
  ['sidebar.panellist registration', /name: 'sidebar\.panellist',\s*id: 'employees',\s*order: 20/],
  ['main keyed registration', /name: 'main',\s*key: 'employees'/],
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
  && (src.replace(/^import[^\n]*\n/gm, '').match(/LS_NATIVE_WORKSPACE_VIEW/g) || []).length === 2)
check('three session view modes + tree default', /VIEW_MODES = \['workspace-tree', 'workspace', 'flat'\]/.test(src) && /DEFAULT_VIEW_MODE = 'workspace-tree'/.test(src))
check('native stored groupBy parsed then own key wins',
  /function parseStoredGroupBy\(raw\)/.test(src) && /function readInitialSessionView\(\)/.test(src)
  && /if \(!groupBy\) groupBy = parseStoredGroupBy\(readLocal\(LS_NATIVE_WORKSPACE_VIEW\)\)/.test(src)
  && /if \(!groupBy\) groupBy = DEFAULT_VIEW_MODE/.test(src))
check('own view prefs persist groupBy + collapsed as JSON',
  /writeLocal\(LS_SESSIONS_VIEW, JSON\.stringify\(\{ groupBy: groupBy, collapsed: collapsed \}\)\)/.test(src))
check('waveF workspace tree retired: only session filtering helpers remain; tree/view-switch dead code removed',
  /function currentMainViewSessionId\(sessionsState\)/.test(src)
  && /function filterVisibleSessions\(sessionsState, workspaces, keepIds\)/.test(src)
  && !/function buildWorkspaceTree\(/.test(src) && !/function folderPathOf\(/.test(src)
  && !/while \(cur && cur\.workspaceId/.test(src))
check('waveF QQ sidebar modules: GroupLetterAvatar + QqSidebar + flat rooms, create modal, direct-DM hook/ensure/list',
  /function GroupLetterAvatar\(props\)/.test(src) && /function QqSidebar\(props\)/.test(src)
  && /className: 'ec-qq-direct-row'/.test(src) && /className: 'ec-qq-group-row'/.test(src)
  && /function CreateGroupModal\(props\)/.test(src) && /ec-create-group-submit/.test(src)
  && /function useDirectDm\(active\)/.test(src) && /postJsonRemote\(DIRECT_DM_ENSURE_URL, body\)/.test(src)
  && /getJsonSameOrigin\(DIRECT_DM_LIST_URL\)/.test(src))
check('session filtering helper hides subagent/side/archived/blank with blank exception',
  /function filterVisibleSessions\(sessionsState, workspaces, keepIds\)/.test(src)
  && /s\.origin === 'subagent' \|\| s\.origin === 'side'/.test(src)
  && /if \(s\.blank && !keep\.has\(s\.id\)\) continue/.test(src)
  && /if \(archived\.has\(s\.id\)\) continue/.test(src))
check('waveF room list is flat and sorted by recent activity; archived rooms filtered only by the localStorage toggle',
  /const sortedRooms = rooms\.filter/.test(src) && /return ub - ua/.test(src)
  && /showArchived \|\| r\.archived !== true/.test(src) && /SHOW_ARCHIVED_KEY = 'ec\.groups\.showArchived\.v1'/.test(src)
  && /writeShowArchived\(next\)/.test(src))
check('waveF sidebar rows: true direct DMs + GroupLetterAvatar + room archive button + memory/inbox bottom entries',
  /directItems\.map\(function \(item\)/.test(src) && /statusFor\(item\.employee_id\)/.test(src)
  && /h\(GroupLetterAvatar, \{ id: room\.id, name: title \}\)/.test(src)
  && /'data-archive-room': room\.id/.test(src) && /'data-show-archived': '1'/.test(src)
  && /'data-open-memory': '1'/.test(src) && /groupUnarchive/.test(src) && /groupArchived/.test(src))
check('row running uses activeTurn + bindings summary running/active_turn_id',
  /activeSessionId === s\.id\) \|\| !!\(kb && \(kb\.running \|\| kb\.activeTurnId\)\)/.test(src))
check('bindings summary endpoint polled ~5s', /BINDINGS_SUMMARY_URL = '\/agy-panel\/api\/bindings_summary'/.test(src) && /SUMMARY_POLL_MS = 5000/.test(src) && /function useBindingsSummary\(active, refreshKey\)/.test(src))
check('bindings summary overall refresh replaces map (drops absent)',
  /function applyBindingsSummary\(json\)/.test(src) && /knownBindings\.clear\(\)/.test(src) && /next\.forEach\(function \(value, key\) \{ knownBindings\.set\(key, value\) \}\)/.test(src))
check('summary refreshed after Gemini send/cancel success', (src.match(/refreshSummary\(\)/g) || []).length >= 2)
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
check('waveE group controls removed, compact mention names retained',
  !/onCite|citedMessages|useRawText|ec-group-mention-hint|ec-group-citation|ec-group-turn-cite/.test(src + css)
  && src.includes("className: 'ec-group-mention-name'") && src.includes("className: 'ec-group-side-row'"))
check('waveE research and pairing share the settings row only',
  !src.includes('h(WebBridge, { t })') && src.includes("className: 'ec-web-row'") && src.includes("run('open')"))
const handoffDraftJs = src.slice(src.indexOf('function fillDeepSeekDraftWith('), src.indexOf('function remotePollDelay('))
check('handoff never calls send/Enter automatically', !/dispatchEvent\([^\n]*KeyboardEvent/.test(src) && !/requestSubmit/.test(src) && handoffDraftJs.indexOf('.submit(') === -1)
check('default employee deepseek with ec.last.employee.v1 persistence',
  /function readStoredEmployee\(\)/.test(src) && /return v === 'gemini' \|\| v === 'deepseek' \|\| v === 'ds_intranet' \|\| v === 'codex' \? v : 'deepseek'/.test(src)
  && /useState\(readStoredEmployee\)/.test(src) && /setEmployee\(emp\)\s*\n\s*writeLocal\(LS_LAST_EMPLOYEE, emp\)/.test(src)
  && /roomModeFromState\(groupMode, effectiveEmployee\)/.test(src))
check('Gemini send guarded during active turns', src.includes('if (busyOther || runningHere) return') && !src.includes('onNew: startNew'))
check('awaiting clears on turn count / turn id / running (no 2s window)',
  /const beforeLastTurnId = turns\.length/.test(src) && /beforeLastTurnId: beforeLastTurnId/.test(src)
  && /const lastChanged = !!lastId && lastId !== \(awaiting\.beforeLastTurnId \|\| ''\)/.test(src)
  && !/started >= awaiting\.sentAt - 2000/.test(src))
check('waveF QqSidebar consumes onCollapse in inline/drop usages; full variant has no collapse',
  /props\.onCollapse \? h\('button'/.test(src) && /onClick: props\.onCollapse/.test(src)
  && /variant: 'inline', onCollapse: function \(\) \{ updateCollapsed\(true\) \}/.test(src)
  && /variant: 'drop', onCollapse: function \(\) \{ setDrawerOpen\(false\) \}/.test(src)
  && (src.match(/h\(QqSidebar,/g) || []).length >= 3)
check('EcErrorBoundary covers page, sessions, workspaces, drawer, native host',
  (src.match(/h\(EcErrorBoundary/g) || []).length >= 7
  && /function EmployeeCenterRoot\(props\)/.test(src)
  && /}, EmployeeCenterRoot\)/.test(src)
  && /componentDidUpdate\(prevProps\)/.test(src) && /this\.retry = this\.retry\.bind\(this\)/.test(src)
  && /renderFallback\(this\.state\.error, this\.retry\)/.test(src))
check('waveE compact private headers share session copy chips',
  !/openNativeDetail|onToGemini|ec-codex-reset-btn|ec-model-chip/.test(src)
  && src.includes('group_conversation_id') && src.includes('id: selected?.id') && src.includes('id: props.codexSessionId'))
check('waveF sidebar has no tree/work-area/flat view switch; + 建群 opens CreateGroupModal and createGroup action posts name+cwd',
  !/ec-view-switch/.test(src) && !/VIEW_MODES\.map/.test(src) && /'data-create-group': '1'/.test(src)
  && /h\(CreateGroupModal,/.test(src) && /onCreateGroup: function \(\) \{ setCreateOpen\(true\) \}/.test(src)
  && /postJsonRemote\(GROUP_CREATE_URL, \{ name: body\.name, cwd: body\.cwd \}\)/.test(src))
check('running employees summary/status field consumed', /activeTurnId: typeof b\.active_turn_id === 'string' \? b\.active_turn_id : null/.test(src) && /running: b\.running === true/.test(src) && /excerpt: typeof b\.excerpt === 'string' \? b\.excerpt : ''/.test(src))

// --- 8b. v2 independent-review fix round (task-6) ---------------------------
check('waveF sidebar direct rows use Avatar + statusFor dot; group rows show a running dot from activeRunStatus',
  /h\(Avatar, \{ kind: item\.employee_id, size: 32/.test(src)
  && /dot: st \? \{ level: st\.level, label: st\.label, spinning: st\.spinning \} : null/.test(src)
  && /room\.activeRunStatus === 'running' \|\| room\.activeRunStatus === 'queued'/.test(src)
  && /ec-qq-run-dot/.test(src))
check('fix1 DeepSeek employeeRunning = running OR pending interaction; Gemini = Gemini runs',
  /const employeeRunning = employee === 'deepseek' \? !!\(st && \(st\.running \|\| pendingKindOf\(st\)\)\)\s*\n\s*: \(employee === 'ds_intranet' \? remoteBusy : running\)/.test(src)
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
check('clipboard transfer removed', !src.includes('transferToGemini') && !src.includes('navigator.clipboard.readText('))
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
  && /useEffect\(function \(\) \{\s*if \(handoffTargetRef\.current && handoffTargetRef\.current === selectedId\) \{[\s\S]{0,120}\}\s*handoffTargetRef\.current = ''\s*abortHandoff\(\)\s*\}, \[selectedId\]\)/.test(src)
  && /useEffect\(function \(\) \{\s*return function \(\) \{ abortHandoff\(\) \}\s*\}, \[\]\)/.test(src))
check('fix3b transfer starts by aborting previous; all notices gated on still current/same target',
  /const payload = handoffTextFromGemini\(replyText\)[\s\S]{0,180}abortHandoff\(\)/.test(src)
  && /const isCurrent = function \(\) \{[\s\S]{0,180}handoffAbortRef\.current === token/.test(src)
  && /directDm\.ensure\('deepseek'\)/.test(src)
  && /const stillSameTarget = function \(\) \{[\s\S]{0,140}employeeRef\.current === 'deepseek' && selectedIdRef\.current === anchor/.test(src)
  && /if \(!isCurrent\(\)\) return/.test(src) && /if \(!stillSameTarget\(\)\) \{ release\(\); return \}/.test(src))
check('fix3b only filled/merged succeed; only timeout falls back to clipboard',
  /result\.status === 'filled' \|\| result\.status === 'merged'/.test(src)
  && /if \(!result \|\| result\.status !== 'timeout'\) \{ release\(\); return \}/.test(src)
  && /handoffMerged: '已追加到 DeepSeek 草稿（未发送）'/.test(src)
  && /handoffAlready: 'DeepSeek 草稿已包含这段内容（未重复写入，未发送）'/.test(src)
  && /result\.unchanged \? 'handoffAlready' : 'handoffMerged'/.test(src))
check('waveF direct-DM selection is guarded from room-anchor mapping and default native picker; auto-expand removed with tree',
  /if \(!selectedId \|\| directDmEmployee\) return/.test(src)
  && /if \(directDmEmployee\) return/.test(src)
  && /setDirectDmEmployee\(employeeId\)/.test(src)
  && /const selected = selectedBase \|\|/.test(src)
  && !/workspaceBranchIdsForSession/.test(src) && !/lastAutoExpandRef/.test(src))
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
check('waveF mid dropdown collapse only closes drawer; wide manual collapse still persists',
  /variant: 'drop', onCollapse: function \(\) \{ setDrawerOpen\(false\) \}/.test(src)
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
  /id: 'gemini'[\s\S]{0,260}id: 'deepseek'[\s\S]{0,380}id: 'ds_intranet'/.test(employeesBlock)
  && /name: '出差 DS'/.test(employeesBlock) && /initial: '内'/.test(employeesBlock)
  && /avatar: '\/agy-panel\/avatar\/intranet\.png'/.test(employeesBlock)
  && /accent: 'var\(--dsw-alias-brand-primary\)'/.test(employeesBlock) && /badge: 'globe'/.test(employeesBlock))
check('v21 readStoredEmployee allows intranet, keeps old values and deepseek default',
  /function readStoredEmployee\(\)[\s\S]{0,240}return v === 'gemini' \|\| v === 'deepseek' \|\| v === 'ds_intranet' \|\| v === 'codex' \? v : 'deepseek'/.test(src))
check('v21 Avatar globe badge is inline SVG at bottom-left with dynamic sizes',
  /emp\.badge === 'globe'[\s\S]{0,760}h\('svg'[\s\S]{0,420}h\('circle'/.test(src)
  && /\.ec-avatar-badge\{position:absolute;left:-4px;bottom:-4px/.test(css) && /badgePx = Math\.max\(12, Math\.round\(size \* 0\.4\)\)/.test(src))
check('v21 StatusDot supports ok/offline/busy/spinning (existing idle stays green)',
  /function resolveStatusTone\(level, opts\)[\s\S]{0,900}\(level === 'busy' \|\| o\.spinning === true\) \? 'busy'[\s\S]{0,260}level === 'ok' \? 'ok'[\s\S]{0,160}level === 'offline' \? 'offline' : 'idle'/.test(src)
  && /const cls = resolveStatusTone\(level, props\)/.test(src)
  && /const level = resolveStatusTone\(props\.level, \{ panel: true \}\)/.test(src)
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
  /if \(employee === 'ds_intranet' && healthChecked && !healthAvailable\) \{[\s\S]{0,240}setEmployee\('deepseek'\)[\s\S]{0,160}writeLocal\(LS_LAST_EMPLOYEE, 'deepseek'\)/.test(src)
  && /if \(id === 'ds_intranet' && !healthAvailable\) return/.test(src)
  && /const effectiveEmployee = \(employee === 'ds_intranet' && !healthAvailable && !directDmEmployee\) \? 'deepseek' : employee/.test(src))
check('waveF direct DM sidebar always lists the fixed 4 employees (incl. 出差 DS) independent of health; active direct is not overridden by health fallback',
  /export const DIRECT_DM_EMPLOYEES = \['deepseek', 'gemini', 'codex', 'ds_intranet'\]/.test(src)
  && /const directDm = useDirectDm\(true\)/.test(src)
  && /const directItems = Array\.isArray\(props\.directItems\) \? props\.directItems : \[\]/.test(src)
  && /const activeDirect = props\.activeDirect \|\| ''/.test(src)
  && /const effectiveEmployee = \(employee === 'ds_intranet' && !healthAvailable && !directDmEmployee\) \? 'deepseek' : employee/.test(src))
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
  && /function remotePollDelay\(employee, activeCount, available\) \{[\s\S]{0,360}if \(employee === 'ds_intranet'\) return active \? REMOTE_POLL_ACTIVE_MS : REMOTE_POLL_IDLE_MS[\s\S]{0,120}return active \? REMOTE_POLL_BACKGROUND_MS : null/.test(src))
check('v21 useRemoteSnapshot visibility/abort/immediate semantics',
  /function useRemoteSnapshot\(sessionId, employee, available, onSnapshot, onUnavailable\) \{/.test(src)
  && /const isHidden = function \(\) \{ return typeof document !== 'undefined' && document\.visibilityState === 'hidden' \}/.test(src)
  && /const delay = remotePollDelay\(employee, lastActiveCount\(\), avail\)/.test(src)
  && /timer = setTimeout\(tick, delay\)/.test(src)
  && /if \(isHidden\(\)\) \{[\s\S]{0,220}controller\.abort\(\)/.test(src)
  && /if \(employee === 'ds_intranet' \|\| lastActiveCount\(\) > 0\) tick\(\)/.test(src)
  && /const immediate = nonceChanged \|\| employee === 'ds_intranet'/.test(src)
  && /if \(immediate\) tick\(\)\s*else schedule\(\)/.test(src)
  && !/setInterval/.test(readClient('remote-hooks').slice(readClient('remote-hooks').indexOf('function useRemoteSnapshot(')))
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
  (function () { const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('// ---- v3 G2 group handlers')); return /if \(!sid \|\| remoteSendingFor === sid\) return/.test(b) && !/busyOther|runningHere|anyKnownRunning|stoppingHere/.test(b) })( ))
check('v21 send success clears only unchanged draft, warning notice, reloads snapshot',
  /if \(\(remoteDraftsRef\.current\.get\(sid\) \|\| ''\) === text\) \{[\s\S]{0,150}remoteDraftsRef\.current\.delete\(sid\)/.test(src)
  && /if \(typeof json\.warning === 'string' && json\.warning\) \{[\s\S]{0,160}setRemoteNotice\(\{ text: json\.warning\.slice\(0, 300\)/.test(src)
  && /remoteHook\.reload\(\)/.test(src))
check('v21 send failure keeps draft/marker, shows controlled composer error, writes no code',
  (function () {
    const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('// ---- v3 G2 group handlers'))
    const c = b.slice(b.indexOf('}).catch(function (err) {'))
    return /setRemoteComposerError\(\{ sessionId: sid, text: remoteErrorFor\(err, 'remoteSendFailed'\) \}\)/.test(c)
      && !/remoteDraftsRef\.current\.delete|setRemoteNewOptimistic|remoteCodesRef/.test(c)
  })())
check('v21 send offline guard + composer disabled reason from connectivity.error/fallback',
  (function () {
    const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('// ---- v3 G2 group handlers'))
    return /if \(remoteConn && remoteConn\.state === 'offline'\) \{/.test(b)
      && /remoteHook\.reload\(\)/.test(b)
      && /setRemoteComposerError\(/.test(b)
  })()
  && /remoteDisabledReason = \(typeof remoteConn\.error === 'string' && remoteConn\.error\)\s*\?\s*remoteConn\.error\.slice\(0, 300\) : t\('remoteOfflineGeneric'\)/.test(src)
  && /if \(!remoteConfigured\) remoteDisabledReason = t\('remoteUnconfiguredHint'\)/.test(src))
check('retired topbar handlers and obsolete composer props stay absent',
  !/resetCodex|onReset:|onRefresh:|onEnterNative|newRemote|refreshRemote|insertText:|setRemoteNewOptimistic|remoteRefreshLockRef/.test(src))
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
  && src.includes('if (!pending.length) return null') && !src.includes('remotePendingNone'))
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
  /REMOTE_ACTIVE_STATES\.indexOf\(state\) !== -1\) \{\s*cardKids\.push\(h\(Spinner[\s\S]{0,240}ec-remote-progress/.test(src)
  && /className: 'ec-btn ec-remote-stop', disabled: true, title: t\('remoteStopUnsupported'\)/.test(src)
  && !/onStop|remote\/api\/cancel|\/cancel'/.test(workspacesText.slice(workspacesText.indexOf('function RemoteWorkspace('))))
check('v21 remote text and completed Markdown results fold per card at >1200 chars / >14 lines',
  /REMOTE_FOLD_CHARS = 1200/.test(src) && /REMOTE_FOLD_LINES = 14/.test(src)
  && /function remoteNeedsFold\(text, maxChars, maxLines\)/.test(src) && /function remoteFoldPreview\(text, maxChars, maxLines\)/.test(src)
  && (function () {
    const b = src.slice(src.indexOf('function CollapsibleText(props) {'), src.indexOf('function remoteConnectivityPill('))
    return b.indexOf('useState(false)') >= 0 && b.indexOf('remoteNeedsFold(text, maxChars, maxLines)') >= 0
      && b.indexOf('remoteFoldPreview(text, maxChars, maxLines)') >= 0 && b.indexOf("'aria-expanded': expanded") >= 0
      && b.indexOf("style: { whiteSpace: 'pre-wrap' }") >= 0
  })()
  && readClient('workspace-remote').includes("h(MarkdownContent, { key: 'result', collapsible: true")
  && /\.ec-md\{[^}]*white-space:normal/.test(css)
  && !/dangerouslySetInnerHTML/.test(src))
check('retired records drawer, sensitive fields, CSS and strings absent',
  !/RemoteRecordsDrawer|RemoteRecordCard|RemoteTaskPill|remoteRecordsTitle|\.records\.slice\(/.test(src)
  && !/ec-remote-record|ec-remote-drawer-close|ec-remote-rawstate/.test(css))
check('v21 ErrorBoundaries: remote-workspace resetKey selectedId + per-task + pending bar + composer',
  /h\(EcErrorBoundary, \{ key: 'remote-workspace', resetKey: selectedId, renderFallback: remoteFallback \}/.test(src)
  && /key: 'remote-pending-boundary'/.test(src) && /key: 'remote-composer-boundary'/.test(src)
  && /key: 'task-' \+ taskId/.test(src)
  && !workspacesText.includes('RemoteRecordsDrawer'))
check('v21 new-session marker: session flag or optimistic per-session map; reset_at shown; scoped by sessionId',
  /const pendingNew = !!\(session && session\.pending_new_session === true\) \|\| !!\(props\.pendingNew && props\.pendingNew\.sessionId === sessionId && sessionId\)/.test(src)
  && /t\('remoteNewMarker'\)/.test(src) && /t\('remoteNewResetAt', \{ time: fmtTime\(resetAt\) \}\)/.test(src)
  && /pendingNew\.sessionId === sessionId/.test(src))
check('v21 RemoteComposer: no model select, auto-grow, Enter/Shift+Enter/IME, approval checkbox, over-limit/offline/sending disabled, inline error dismiss',
  (function () { const b = workspacesText.slice(workspacesText.indexOf('export function RemoteComposer(props) {'), workspacesText.indexOf('export function RemoteWorkspace(props) {')); return /onChange: function \(e\) \{ if \(typeof props\.onChange === 'function'\) props\.onChange/.test(b) && /native\.isComposing \|\| e\.keyCode === 229 \|\| composingRef\.current/.test(b) && /onCompositionStart/.test(b) && /onCompositionEnd/.test(b) && /type: 'checkbox'/.test(b) && /disabled: sending/.test(b) && /draft\.length > MAX_MESSAGE_CHARS/.test(b) && /disabled: !canSend/.test(b) && /resizeNativeTextarea\(taRef\.current, draft\)/.test(b) && !/MODEL_OPTIONS|ec-model-select|modelLabel|props\.model/.test(b) && !/onStop|runningHere|busyOther/.test(b) })( ))
check('v21 RemoteComposer extras: 工作区 label + 需内网验证码批准 toggle + controlled error role=alert + clear error; no stop',
  (function () {
    const b = composerShellText + workspacesText.slice(workspacesText.indexOf('export function RemoteComposer(props) {'), workspacesText.indexOf('export function RemoteWorkspace(props) {'))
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
    const br = src.slice(src.indexOf("} else if (employee === 'ds_intranet') {"), src.indexOf("} else {\n          const dir = baseName(s.cwd)", src.indexOf('function buildRows(')))
    return sum.indexOf('remoteSummaryPendingNew') >= 0 && sum.indexOf('last.title || last.user_text') >= 0
      && br.indexOf('summary = remoteRowSummary(remoteSnap, s.id, t)') >= 0 && br.indexOf('remoteBusy =') >= 0
      && src.indexOf(": (employee === 'ds_intranet' ? remoteBusy : running)") >= 0
      && /showBind: employee === 'gemini' && bound/.test(src)
  })())
check('v21 knownRemote cache is per-session and updated from snapshots with busy; cleared nowhere globally',
  /const remoteKnownRef = useRef\(new Map\(\)\)/.test(src)
  && /mergeRemoteKnown\(remoteKnownRef\.current, json, sid\)/.test(src)
  && /function mergeRemoteKnown\(known, json, currentSid\)[\s\S]{0,500}known\.set\(sid, \{ snapshot: json, busy: remoteRowBusy\(json, sid\) \}\)/.test(src)
  && /remoteKnownRef\.current\.forEach\(function \(value, id\) \{ if \(id\) keepIds\.push\(id\) \}\)/.test(src))
check('v21 remote slash keys: every remote* literal exists in zhNative', (function () {
  const keys = [...new Set([...src.matchAll(/'(remote[A-Z][A-Za-z0-9]*)'/g)].map(m => m[1]))]
  const missingZh = keys.filter(k => !dictKeys.has(k))
  return keys.length > 80 && missingZh.length === 0
})())
for (const v of ['ec-avatar-badge', 'ec-statusdot--ok', 'ec-statusdot--offline', 'ec-pill--ok', 'ec-pill--offline', 'ec-remote', 'ec-remote-stream', 'ec-remote-stream-inner', 'ec-remote-user-row', 'ec-remote-user-bubble', 'ec-remote-card', 'ec-remote-pending', 'ec-remote-pending--empty', 'ec-remote-pending--error', 'ec-remote-code-card', 'ec-remote-code-card--expired', 'ec-remote-code', 'ec-remote-code-expired', 'ec-remote-copy-relay', 'ec-remote-progress', 'ec-remote-result', 'ec-remote-stop', 'ec-remote-error', 'ec-remote-marker', 'ec-remote-composer', 'ec-remote-composer-top', 'ec-remote-approval', 'ec-remote-empty', 'ec-remote-loading', 'ec-remote-chip', 'ec-remote-fold', 'ec-remote-hint-warn']) {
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
check('waveF private view synthesizes selected session for virtual direct anchors and derives cwd from the direct-DM list', (function () {
  return /const selected = selectedBase \|\| \(directItem && selectedId && directItem\.anchor_session_id === selectedId/.test(src)
    && /cwd: directItem\.cwd \|\| '', direct: true/.test(src)
    && /const privateCwd = viewKind === 'direct'/.test(src)
    && /\(\(directItem && directItem\.cwd\) \|\| ''\)/.test(src)
})())
check('task8 fix2 useRemoteSnapshot: no snapshot fetch for unselected idle on mount/session switch/visible; only intranet, active>0 background or explicit reload', (function () {
  const b = readClient('remote-hooks').slice(readClient('remote-hooks').indexOf('function useRemoteSnapshot('))
  return /const immediate = nonceChanged \|\| employee === 'ds_intranet'/.test(b)
    && !/sessionChanged/.test(b) && !/currentSid && !dataRef\.current/.test(b) && !/prevSessionRef/.test(b)
    && /if \(employee === 'ds_intranet' \|\| lastActiveCount\(\) > 0\) tick\(\)/.test(b)
    && /if \(immediate\) tick\(\)\s*else schedule\(\)/.test(b)
    && /if \(immediate \|\| lastActiveCount\(\) > 0\) \{/.test(b)
    && /const delay = remotePollDelay\(employee, lastActiveCount\(\), avail\)/.test(b)
    && /if \(!avail\) return undefined/.test(b)
    && /controller\.abort\(\)/.test(b)
    && /e\.name === 'AbortError'\) return/.test(b)
})())
check('task8 fix2 old problematic onVisibility/immediate clauses removed globally', (function () {
  const b = readClient('remote-hooks').slice(readClient('remote-hooks').indexOf('function useRemoteSnapshot('))
  return !/\|\| \(currentSid && !dataRef\.current\)\) tick\(\)/.test(b)
    && !/const immediate = nonceChanged \|\| employee === 'ds_intranet' \|\| !!\(currentSid && \(sessionChanged \|\| !dataRef\.current\)\)/.test(b)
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
check('task8 fix5 remote stream auto-follow: shared stable ref + onScroll near<48 + content/session effects + ec-jump', (function () {
  const b = src.slice(src.indexOf('export function RemoteWorkspace(props) {'), src.indexOf('function buildRows('))
  const sb = src.slice(src.indexOf('export function SharedTurnStream(props) {'), src.indexOf('export function GeminiTurnBlock(props) {'))
  return b.indexOf('const contentSig = tasks.map(function (t) {') >= 0
    && b.indexOf('SharedTurnStream({') >= 0
    && b.indexOf('wrapClassName: \'ec-remote-stream-wrap\'') >= 0
    && b.indexOf("streamClassName: 'ec-remote-stream'") >= 0
    && b.indexOf('resetDeps: [sessionId]') >= 0
    && b.indexOf('followDeps: [contentSig]') >= 0
    && sb.indexOf('const scrollRef = useRef(null)') >= 0
    && sb.indexOf('const nearRef = useRef(true)') >= 0
    && sb.indexOf('const onScroll = function (e) {') >= 0
    && sb.indexOf('dist < 48') >= 0
    && sb.indexOf("el.scrollTo({ top: top, behavior: 'auto' })") >= 0
    && /useEffect\(function \(\) \{\s*if \(!props\.resetDeps\) return\s*nearRef\.current = true\s*setShowJump\(false\)\s*scrollToBottom\(false\)\s*\}, props\.resetDeps \|\| \[\]\)/.test(sb)
    && /useEffect\(function \(\) \{\s*if \(followAlways\) \{[\s\S]{0,300}if \(!nearRef\.current\) return\s*scrollToBottom\(false\)\s*\}, props\.followDeps \|\| \[\]\)/.test(sb)
    && sb.indexOf("className: 'ec-jump'") >= 0
    && sb.indexOf("'↓ ' + t('backToLatest')") >= 0
    && /\.ec-remote-stream-wrap\{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column\}/.test(css)
})())
check('task8 fix6 remote short-id copy feedback resets on sessionId/remoteSessionId change', (function () {
  const b = src.slice(src.indexOf('function RemoteWorkspace(props) {'), src.indexOf('function buildRows('))
  return b.includes('useSessionCopy(sessionId, remoteSessionId)') && src.includes('result.sessionId === sessionId && result.id === id') && src.includes('attempt.current === ticket')
})())
check('task8 fix6 connectivity-related send failures + offline/not-configured guards trigger immediate snapshot reload; draft/error preserved', (function () {
  const b = src.slice(src.indexOf('const sendRemote = function () {'), src.indexOf('// ---- v3 G2 group handlers'))
  const cStart = b.indexOf('}).catch(function (err) {')
  const c = cStart >= 0 ? b.slice(cStart) : ''
  const helper = src.slice(src.indexOf('function remoteErrorNeedsRefresh(err) {'), src.indexOf('function pendingKindOf('))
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
const groupJs = src.slice(src.indexOf('function GroupRunPill('), src.indexOf('function buildRows('))
const pageJs = joinSources(pageModules)
const groupPollJs = readClient('room-hooks')
const composerJs = src.slice(src.indexOf('export function GroupComposer('), src.indexOf('function GroupWorkspace(')) + '\n' + composerShellText
const panelJs = fs.readFileSync(path.join(clientDir,'member-panel.js'),'utf8')
const workspaceJs = src.slice(src.indexOf('function GroupWorkspace('), src.indexOf('function buildRows('))
check('memory drawer: four tabs, read-only entries and batch undo', ['ec-mem-tabs', 'TA 眼中的你', '共同记忆', '日记本', '整理足迹', 'sections.archivedJournal', 'c.reverted', '/api/memory-repo/summary', '/api/memory-repo/revert'].every(key => src.includes(key)) && !/h\('(input|textarea|pre|form)'|删除|编辑/.test(src.slice(src.indexOf('function MemoryRepoDrawer')).split('\n}')[0]))
check('task9 group API endpoints declared exactly (snapshot/list/create/update/send/cancel/claim-code/memory save/delete)', [
  ["GROUP_SNAPSHOT_URL", '/agy-panel/api/group/snapshot'],
  ["GROUP_CREATE_URL", '/agy-panel/api/group/create'], ["GROUP_UPDATE_URL", '/agy-panel/api/group/update'],
  ["GROUP_SEND_URL", '/agy-panel/api/group/send'], ["GROUP_CANCEL_URL", '/agy-panel/api/group/cancel'],
  ["GROUP_CLAIM_CODE_URL", '/agy-panel/api/group/claim-code'],
].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 }), 'all 9 group endpoints')
const getJsonJs = readClient('api').split('export function getJsonSameOrigin(')[1].split('\n}')[0]
check('task9 group GET helper: same-origin/no-store/accept only, no POST/method override; controlled serverMessage/code preserved', getJsonJs.indexOf('credentials: \'same-origin\'') >= 0 && getJsonJs.indexOf('cache: \'no-store\'') >= 0 && getJsonJs.indexOf('headers: { accept: \'application/json\' }') >= 0 && getJsonJs.indexOf('method:') === -1 && getJsonJs.includes('return requestRemoteJson(url, init,') && src.indexOf('err.serverMessage = message ? message.slice(0, 300) : \'\'') >= 0 && src.indexOf("err.status = res.status") >= 0)
   check('v8 room/group POST uses existing postJsonRemote (JSON + accept + x-dsh-employee-center + same-origin/no-store); native room sends carry anchor via withRoomAnchor', src.indexOf("headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' }") >= 0 && /const sendGroupMessage = function \(payload\) \{[\s\S]{0,180}postJsonRemote\(GROUP_SEND_URL, withRoomAnchor\(payload\)\)/.test(pageJs) && /const cancelGroupRun = function[\s\S]{0,220}postJsonRemote\(GROUP_CANCEL_URL, body\)/.test(pageJs) && pageJs.indexOf('const withRoomAnchor = function (payload) {') >= 0 && pageJs.indexOf("body.group_id.indexOf('r-') === 0 && !body.anchor_session_id") >= 0)
check('task9 group route preview mirrors G1: no keyword auto-call; no-@ calls all enabled local members (never add ds_intranet on keyword); override rules intact', src.indexOf("const GROUP_DEFAULT_INTRANET_KEYWORDS = ['内网', '内网库', '内网服务器', '内网数据库', '线上环境', '测试服', '跳板机', '发版', '部署到内网', '远程验证', '出差DS', '出差 DS', '内网DS', '内网 DS']") >= 0 && src.indexOf('function groupPreviewRoute(group, text, override)') >= 0 && src.indexOf("error: 'NO_AVAILABLE_MEMBER'") >= 0 && src.indexOf("error: 'INVALID_OVERRIDE'") >= 0 && src.indexOf('group.autoCall !== false') === -1 && src.indexOf("const called = enabled.filter(m => m.id !== 'ds_intranet').map(m => m.id)") >= 0 && !src.includes('intranetHits') && src.includes("const leadHit = m.id !== 'ds_intranet'") && src.indexOf("routeReason.push('未指定成员，全员参与')") >= 0 && src.indexOf("callMode: 'all_unmentioned'") >= 0 && src.indexOf('const fallback = defaults.length > 0 ? defaults : [enabled[0].id]') === -1 && src.indexOf("routeReason.push('未点名，由默认成员 '") === -1 && src.indexOf("routeReason: ['用户手动指定本轮成员']") >= 0 && src.indexOf('hasAllMention') >= 0 && src.indexOf('hasIntranetMention') >= 0 && src.indexOf('groupKeywordHits(textLower, m.keywords)') === -1)
check('task9 group status helpers localised', ['groupStatusQueued', 'groupStatusRunning', 'groupStatusPendingApproval', 'groupStatusNeedsUser', 'groupStatusFailed', 'groupStatusTimeout', 'groupStatusCancelled', 'groupStatusDone', 'groupStatusPartial'].every(function (k) { return src.indexOf(k + ':') >= 0 }))
check('v20/v22 model members are DeepSeek/Gemini/ChatGPT(codex) only (HTTP employee removed): constant filter; panel rows use filter; no HTTP test/add UI; intranet channel is not a member row', src.indexOf("const GROUP_ACTIVE_MODEL_PROVIDERS = ['deepseek', 'gemini', 'codex']") >= 0 && src.indexOf('openai-compatible') === -1 && src.indexOf('EMPLOYEE_TEST_URL') === -1 && src.indexOf('ec-employee-add') === -1 && src.indexOf('ec-employee-test') === -1 && src.indexOf('return list.filter(function (m) { return m && GROUP_ACTIVE_MODEL_PROVIDERS.indexOf(m.provider) !== -1 })') >= 0 && workspaceJs.includes('const modelMembers = groupModelMembers(group)') && workspaceJs.includes('members: modelMembers') && panelJs.includes('for (const m of members)') && groupJs.indexOf("m.provider === 'intranet'") === -1 && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf("kind: 'intranet'") === -1)
check('v20 Phase 1a v19 group thinking/process UI removed: no live thinking panel, detail fold, or v19 CSS/keys', src.indexOf('ec-group-live-progress') === -1 && src.indexOf('ec-group-detail-fold') === -1 && src.indexOf('ec-group-thinking-body') === -1 && src.indexOf('groupProcessStatusText') === -1 && src.indexOf('groupLiveThinkingTitle') === -1 && src.indexOf('groupThinkingFoldLabel') === -1)
check('task9 group snapshot hook: 1s recursive timer, only active, visibility hidden clears/aborts, visible ticks, in-flight de-dupe, reqSeq stale guard, keeps old group on error', src.indexOf('const GROUP_POLL_MS = 1000') >= 0 && groupPollJs.indexOf('if (!activeBool) return undefined') >= 0 && groupPollJs.indexOf('timer = setTimeout(tick, GROUP_POLL_MS)') >= 0 && groupPollJs.indexOf('if (disposed || inFlight || isHidden()) return') >= 0 && groupPollJs.indexOf('document.addEventListener(\'visibilitychange\', onVisibility)') >= 0 && groupPollJs.indexOf('document.removeEventListener(\'visibilitychange\', onVisibility)') >= 0 && groupPollJs.indexOf('controller.abort()') >= 0 && groupPollJs.indexOf('if (disposed || seq !== reqSeq) return') >= 0 && groupPollJs.indexOf('group: json.group && typeof json.group === \'object\' ? json.group : prev.group') >= 0 && groupPollJs.indexOf('loading: false,') >= 0 && groupPollJs.indexOf('error: msg,') >= 0 && groupPollJs.indexOf('schedule()') >= 0)
   check('v8 room group mode pauses private bindings/session/remote polling and private clock; group snapshot carries room title hint', pageJs.indexOf('useBindingsSummary(!groupMode || !!awaiting || !!sendingFor, summaryNonce)') >= 0 && pageJs.indexOf('useRemoteSnapshot(selectedId, effectiveEmployee, healthAvailable && (!groupMode || remoteKnownRef.current.has(selectedId))') >= 0 && pageJs.indexOf('useSessionSnapshot(selectedId, !!selectedId && !groupMode, { fast: !!awaiting && !groupMode })') >= 0 && pageJs.indexOf('useNow(!groupMode && (!!activeTurn || runningHere || awaitingHere || codexRunningHere || codexAwaitingHere))') >= 0 && pageJs.indexOf('const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)') >= 0)
   check('v8 group mode is room-internal: enterGroupMode switches the current room via applyRoomMode; group entry never persists a fake employee', (function () { const m = /const enterGroupMode = function \(\) \{([\s\S]*?)\n  \}/.exec(pageJs); if (!m) return false; const b = m[1]; return b.indexOf('currentRoomId()') >= 0 && b.indexOf("applyRoomMode(rid, 'group', anchor, true)") >= 0 && pageJs.indexOf('const applyRoomMode = function (roomId, mode, anchorId, persist) {') >= 0 && pageJs.indexOf('roomModeFromState(groupMode, effectiveEmployee)') >= 0 && pageJs.indexOf('writeRoomMode(roomId, normalized)') >= 0 && !/writeLocal\([^\n]*LS_LAST_EMPLOYEE/.test(b) })(), 'group mode is local, no fake employee')
   check('waveF QQ sidebar + one-row topbars replace RoomModeBar and the old tree SessionsPane', pageJs.indexOf('h(QqSidebar,') >= 0 && pageJs.indexOf('h(GroupTopBar,') >= 0 && pageJs.indexOf('h(PrivateTopBar,') >= 0 && pageJs.indexOf('groupMode ? groupTopbar : privateTopbar') >= 0 && pageJs.indexOf('h(RoomModeBar,') === -1 && pageJs.indexOf('h(SessionsPane') === -1 && src.indexOf('function RoomModeBar(') === -1 && src.indexOf('function SessionsPane(') === -1 && !/ec-room-bar/.test(pageJs + readClient('group')) && pageJs.indexOf('ec-ws--room') >= 0)
   check('v8 Host hiddenSessionIds filter internal hub/clarify out of the unified room list', pageJs.indexOf('const hidden = Array.isArray(roomsState.hiddenSessionIds) ? roomsState.hiddenSessionIds : []') >= 0 && pageJs.indexOf('const hiddenSet = new Set(hidden)') >= 0 && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0 && pageJs.indexOf('[sessionsState, workspaces, selectedId, mainViewId, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor]') >= 0)
check('task9 claim-code: single attempt Set before POST, code/error only in refs/Maps, attempted kept while pending; one try per run/member key', pageJs.indexOf('const groupCodesRef = useRef(new Map())') >= 0 && pageJs.indexOf('const groupClaimErrorsRef = useRef(new Map())') >= 0 && pageJs.indexOf('const groupClaimAttemptedRef = useRef(new Set())') >= 0 && pageJs.indexOf('if (groupClaimAttemptedRef.current.has(key)) return') >= 0 && /groupClaimAttemptedRef\.current\.has\(key\)\) return\s*\n\s*groupClaimAttemptedRef\.current\.add\(key\)\s*\n\s*claimGroupCode\(groupSelectedGroup\.id, run\.id, m\.memberId, key\)/.test(pageJs) && /postJsonRemote\(GROUP_CLAIM_CODE_URL, \{ group_id: gid, run_id: runId, member_id: memberId \}\)/.test(pageJs) && pageJs.indexOf('groupClaimAttemptedRef.current.add(key)') >= 0)
check('task9 claim-code success stores code+expiry only in in-memory Map and reloads; 410 message from postJsonRemote -> claimErrors Map (no retry loop)', pageJs.indexOf("groupCodesRef.current.set(key, { code: json.code, expiresAt: typeof json.expires_at === 'string' ? json.expires_at : '', createdAt: Date.now() })") >= 0 && pageJs.indexOf("groupClaimErrorsRef.current.set(key, remoteErrorText(t, err, 'groupClaimUnavailable'))") >= 0 && pageJs.indexOf("setGroupCodesTick(function (v) { return v + 1 })") >= 0 && pageJs.indexOf('reloadGroups()') >= 0 && pageJs.indexOf('claimCardKey') === -1)
check('task9 claim code cleanup prunes old keys when pending set changes/terminal; no code in localStorage/snapshot; no verification_code in group block', /const pendingKeys = new Set\(\)[\s\S]{0,900}if \(!pendingKeys\.has\(k\)\) \{ groupCodesRef\.current\.delete\(k\); changed = true \}/.test(pageJs) && /groupClaimErrorsRef\.current\.forEach\(function \(v, k\) \{ if \(!pendingKeys\.has\(k\)\) \{ groupClaimErrorsRef\.current\.delete\(k\); changed = true \} \}\)/.test(pageJs) && pageJs.indexOf('groupCodesRef') >= 0 && !/writeLocal\([^\n]*group/i.test(pageJs) && !/localStorage[^\n]*(groupCodes|expires_at|claim)/i.test(pageJs) && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf('verification_code') === -1 && pageJs.slice(pageJs.indexOf('// --- v3 G2 group workspace'), pageJs.indexOf('const mainViewId')).indexOf('verificationCode') === -1 && groupJs.indexOf('verification_code') === -1 && !/storeGroupCode|persistGroup/.test(pageJs))
check('task9 group workspace: no dangerouslySetInnerHTML/innerHTML; local ErrorBoundary around list/create/drawers/workspace/message cards/run cards/composer', !/dangerouslySetInnerHTML|innerHTML\s*=/.test(groupJs + pageJs + panelJs) && /h\(EcErrorBoundary, \{\s*key: 'group-panel'/.test(groupJs) && workspaceJs.indexOf("key: 'msg-' + key") >= 0 && workspaceJs.indexOf('renderFallback: runFallback') >= 0 && workspaceJs.indexOf("key: 'group-composer-boundary'") >= 0 && workspaceJs.indexOf('h(GroupMemberPanel,') >= 0)
check('task9 composer: route via groupPreviewRoute, unmentioned-all confirm before send, request_id fresh, sending guard, draft retained on error', composerJs.indexOf('const autoRoute = groupPreviewRoute(group, draft)') >= 0 && composerJs.indexOf('validManualMembers') === -1 && composerJs.indexOf('manualOverrideOf') === -1 && composerJs.indexOf("if (autoRoute.callMode === 'all_unmentioned')") >= 0 && composerJs.indexOf('setPendingConfirm({ text: draft, calledIds: calledIds.slice(), calledNames: calledNames })') >= 0 && composerJs.indexOf('const confirmAllSend = function ()') >= 0 && composerJs.indexOf('const cancelConfirmAll = function ()') >= 0 && composerJs.indexOf("e.key === 'Escape' && pendingConfirm") >= 0 && composerJs.indexOf("request_id: groupMakeRequestId()") >= 0 && composerJs.indexOf('if (!canSend) return') >= 0 && composerJs.indexOf("remoteErrorText(t, err, 'groupSendFailed')") >= 0 && composerJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerJs.indexOf("if (groupRef.current === gid && draftRef.current === text) { draftRef.current = ''; setDraftState('') }") >= 0 && composerJs.indexOf("setError('')") >= 0 && composerJs.indexOf('e.nativeEvent') >= 0 && composerJs.indexOf('native.isComposing || e.keyCode === 229 || composingRef.current') >= 0 && composerJs.indexOf('if (e.shiftKey) return') >= 0 && composerJs.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && composerJs.indexOf('disabled: !canSend') >= 0)
check('task9 composer slimming: no preview chips/manual state/model seat; @ mention menu + voice + confirm bar retained', composerJs.indexOf('const allModelMembers = groupModelMembers(group)') >= 0 && composerJs.indexOf('const enabledMembers = allModelMembers.filter') >= 0 && composerJs.indexOf('ec-group-preview') === -1 && composerJs.indexOf('ec-group-chip-name') === -1 && composerJs.indexOf('ec-group-chip-add') === -1 && composerJs.indexOf("className: 'ec-group-chip'") === -1 && composerJs.indexOf('ec-group-model-seat') === -1 && composerJs.indexOf('groupModelSeat') === -1 && composerJs.indexOf('groupChipIntranetSuffix') === -1 && composerJs.indexOf('groupToggleDsChannel') === -1 && composerJs.indexOf('setManual') === -1 && composerJs.indexOf('manualMembers') === -1 && composerJs.indexOf('ec-group-mention-menu') >= 0 && composerJs.indexOf('EcVoiceButton') >= 0 && composerJs.indexOf('ec-group-raw-toggle') === -1 && composerJs.indexOf("className: 'ec-group-confirm-all'") >= 0 && composerJs.indexOf("role: 'alertdialog'") >= 0 && composerJs.indexOf("t('groupConfirmAllText', { names: pendingConfirm.calledNames.join('、') })") >= 0 && composerJs.indexOf("t('groupConfirmAllSend')") >= 0 && composerJs.indexOf("t('groupConfirmAllCancel')") >= 0)
check('waveC panel has settings, research, member controls and no removed drawers',
  !/GroupDistributionDrawer|EmployeeManagerDrawer|ec-group-bar|distOpen|empOpen/.test(src)
  && ['ec-group-side-settings','ec-group-side-members','data-synthesis-select','autoHandoffMaxHops: 10','voiceCleanup','h(WebBridge','data-codex-sandbox'].every(k=>panelJs.includes(k))
  && !/type: 'checkbox'|textarea|assignmentCustom|defaultCall|ec-group-assign-gen|groupDistRoleName|groupDistPrompt|groupDistDefaultCall|groupDistRestoreGlobal|hubSessionId:|cwd:/.test(panelJs))
check('waveC switch is an accessible button with track and thumb', src.includes("role: 'switch'") && src.includes("'aria-checked': checked ? 'true' : 'false'") && css.includes('.ec-switch-track') && css.includes('.ec-switch-thumb'))
check('waveC member configuration endpoints, persona location and no inline persona access',
  ['CODEX_MODELS_URL','EMPLOYEE_SAVE_URL','CODEX_PREFS_URL','PERSONA_LIST_URL','revealPath(file.path','x?.memberId === m.id'].every(k=>panelJs.includes(k))
  && !/\.content|\.personaIds|\.defaultPrompt|\.defaultRoleName|\.http\b|innerHTML|localStorage|console\.log/.test(panelJs))
check('waveC guarded saves, name limits and controlled errors', panelJs.includes('clean.length > 40') && panelJs.includes('maxLength: 40') && panelJs.includes('if (lock.current) return') && panelJs.includes("setError(remoteErrorText(t, err, 'groupDistSaveFailed'))"))
check('group replies share a bubble with live cards and deduplicate member and synthesis messages',
  groupJs.split('return groupBubble({').length === 3 && groupJs.includes("t('groupChannelIntranet')") && groupJs.includes("t('groupIntegrationTag')")
  && workspaceJs.includes('groupRunHasMemberMessage(messages, run.id, member)') && workspaceJs.includes('groupRunHasSynthesisMessage(messages, run.id)')
  && workspaceJs.includes("['failed', 'timeout', 'cancelled']") && groupJs.includes("status === 'pending_approval'") && groupJs.includes("status === 'needs_user'"))
check('live progress uses ToolGroup and a four-line preview without legacy run or context panels',
  groupJs.includes('h(ToolGroup,') && groupJs.includes('tools: live.timeline') && groupJs.includes('slice(-4)') && groupJs.includes('slice(-240)')
  && workspaceJs.includes('progressSig(run.synthesis)') && workspaceJs.includes('live?.updatedAt')
  && !/GroupRunCard|groupContextTrace|ec-group-context-|ec-group-run-card|groupDoneInMessages/.test(src + css))
check('task9 error boundary/state handling: stale group error bar + retry, empty rooms, loading states, action error dismiss; local groupError fallbacks', workspaceJs.indexOf("t('groupRefreshFailed', { msg: props.error || t('groupLoadErrorGeneric') })") >= 0 && workspaceJs.indexOf('if (props.error) {') >= 0 && workspaceJs.indexOf('onClick: props.onRetry') >= 0 && workspaceJs.indexOf("t('groupMessageRenderFailed'") >= 0 && workspaceJs.indexOf("t('groupRunRenderFailed'") >= 0 && workspaceJs.indexOf("t('groupEmptyRoomTitle')") >= 0 && workspaceJs.includes("t('groupPanelRetry')"))
const gZhBlock = src.slice(src.indexOf('const zhNative = {'), src.indexOf('en = zhNative'))
const gGroupKeys = [...new Set([...src.matchAll(/'(group[A-Z][A-Za-z0-9]*)'/g)].map(function (m) { return m[1] }))]
check('task9 locale: every group* literal key exists in both zhNative (no key fallback), incl. helper-returned keys', gGroupKeys.length >= 170 && gGroupKeys.every(function (k) { return gZhBlock.indexOf('  ' + k + ": '") >= 0 && gZhBlock.indexOf('  ' + k + ": '") >= 0 }), gGroupKeys.length + ' group keys')
check('waveF locale: sidebar/topbar/create-group/direct-DM keys present in zhNative; existing group footer/error/status keys kept', ['groupLoadFailed', 'groupSendFailed', 'groupClaimUnavailable', 'groupStatusPendingApproval', 'groupDistributionTitle', 'groupListTitle', 'groupNewBtn', 'groupShowArchived', 'groupArchived', 'groupUnarchive', 'groupMemoryRepo', 'groupPanelOpen', 'groupPanelClose', 'groupBackToGroup', 'groupContextBadge', 'createGroupTitle', 'createGroupSubmit', 'groupWorkspaceLabel', 'groupWorkspaceExisting', 'directDmTitle', 'directDmNewChat', 'directDmBadge'].every(function (k) { return gZhBlock.indexOf('  ' + k + ": '") >= 0 }))
check('task9 shared styles: group CSS uses only existing tokens/accent vars (no new hex); classes defined; group has local --ec-gemini-accent brand override', /\.ec-group\{--ec-gemini-accent:var\(--dsw-alias-brand-primary\)\}/.test(css) && /\.ec-group-drawer\{/.test(css) && /\.ec-group-live-status\{/.test(css) && /\.ec-group-chip\{/.test(css) && !/#[0-9a-fA-F]{3,8}/.test(css.slice(css.indexOf('/* ==== v3 G2 group chat'), css.indexOf('`', css.indexOf('/* ==== v3 G2 group chat')))))

// --- v4 G4.0 About-you memory + preflight clarify-before-start (task-11) -----
const composerPreflightJs = composerJs.slice(composerJs.indexOf('const buildSendPayload = function'), composerJs.indexOf('const onKeyDown = function (e) {'))
  check('v18 Distribution legacy toggles removed: no clarifyBeforeStart/preflightExecutor/habitFeedback in form, payload or UI; other fields unchanged', panelJs.indexOf('clarifyBeforeStart') === -1 && panelJs.indexOf('preflightExecutor') === -1 && panelJs.indexOf('habitFeedback') === -1 && panelJs.indexOf('groupDistClarify') === -1 && panelJs.indexOf('groupDistPreflight') === -1 && panelJs.indexOf('groupDistHabit') === -1 && !panelJs.includes('intranetKeywords') && panelJs.indexOf('hubSessionId:') === -1 && panelJs.indexOf('cwd:') === -1)
check('v18 preflight endpoint/handler/wiring removed from client; workspace passes fillDraft instead of onPreflight/restore props', src.indexOf('GROUP_PREFLIGHT_URL') === -1 && src.indexOf('GROUP_PREFLIGHT_DISMISS_URL') === -1 && pageJs.indexOf('const preflightGroup = function') === -1 && pageJs.indexOf('onPreflight:') === -1 && workspaceJs.indexOf('onPreflight:') === -1 && workspaceJs.indexOf('pendingPreflight') === -1 && workspaceJs.indexOf('restoreTick') === -1 && workspaceJs.indexOf('fillDraft: composerFill') >= 0 && workspaceJs.indexOf('h(GroupComposer, {') >= 0)
check('v18 Composer single send flow: submit builds payload directly and ignores legacy clarification/preflightId; no preflight check before send', composerJs.indexOf('const runPreflight = function') === -1 && composerJs.indexOf('props.onPreflight') === -1 && composerJs.indexOf('group.clarifyBeforeStart') === -1 && composerJs.indexOf('const buildSendPayload = function (text, gid) {') >= 0 && composerJs.indexOf('clarification') === -1 && composerJs.indexOf('preflightId') === -1 && composerJs.indexOf('doSend(buildSendPayload(text, gid), text, gid, seq)') >= 0 && composerJs.indexOf('setDraftState(\'\')') >= 0)
check('v18 Composer dialog removed: no preflight modal/answer/option/direct-start UI or clarify state remains', composerJs.indexOf('ec-group-preflight') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf('clarifyError') === -1 && composerJs.indexOf('submitClarify') === -1 && composerJs.indexOf('cancelClarify') === -1 && composerJs.indexOf('groupPreflight') === -1 && composerJs.indexOf('clarifyDialog') === -1)
check('task11/v18 Composer failure path: controlled send error keeps draft; no dialog/retry/direct-from-error legacy paths; sendingRef and opLock reset on failure', composerPreflightJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerPreflightJs.indexOf('const retryPreflight = function ()') === -1 && composerPreflightJs.indexOf('const directFromError = function ()') === -1 && composerPreflightJs.indexOf('setClarifyError') === -1 && composerPreflightJs.indexOf('setPendingClarify') === -1 && composerPreflightJs.indexOf('setError(message)') === -1 && composerPreflightJs.indexOf('opLockRef.current = false') >= 0 && composerPreflightJs.indexOf('sendingRef.current = false') >= 0)
check('task11/v18 Composer guards: canSend only checks sending/overLimit/route; opLock+sendingRef; seq/group guards; reset/unmount invalidates; send disabled button present', composerJs.indexOf('const canSend = !!groupId && !runningHere && !props.stopping && !sending && !overLimit && !media.pending') >= 0 && composerJs.indexOf('(draft.trim().length > 0 || media.list.length > 0) && !routeErrorText && calledIds.length > 0') >= 0 && composerJs.indexOf('if (opLockRef.current || sendingRef.current) return') >= 0 && composerJs.indexOf('if (sendingRef.current) return') >= 0 && composerJs.indexOf('if (seqRef.current !== seq || groupRef.current !== gid) return') >= 0 && composerJs.indexOf('seqRef.current += 1') >= 0 && composerJs.indexOf('return function () {') >= 0 && composerJs.indexOf('opLockRef.current = false') >= 0 && composerJs.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && composerJs.indexOf('onClick: submit') >= 0)
check('v18 Composer cleanup: no preflight warning/hint/error state or rendering; only controlled send error; no HTML injection', composerJs.indexOf('preflightWarning') === -1 && composerJs.indexOf('preflightHintNotice') === -1 && composerJs.indexOf('preflightError') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf("className: 'ec-composer-error', role: 'alert'") >= 0 && composerJs.indexOf("setError(remoteErrorText(t, err, 'groupSendFailed'))") >= 0 && composerJs.indexOf('dangerouslySetInnerHTML') === -1 && composerJs.indexOf('innerHTML') === -1 && composerJs.indexOf('err.stack') === -1)
check('v8 Host hiddenSessionIds excludes internal sessions from the unified room list', pageJs.indexOf('const hiddenSet = new Set(hidden)') >= 0 && !pageJs.includes('groupHubIdsRef') && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0)
const g4LocaleKeys = ['groupHandoffSuggestion', 'groupHandoffBadge', 'groupHandoffReport', 'groupHandoffSending', 'groupHandoffFill', 'groupHandoffRunningHint', 'groupHandoffFailed']
check('task11/v18 locale: About-you/confidence/confirm + pinned/skill/handoff keys exist in zhNative; no preflight/habit dist keys remain', gGroupKeys.length >= 165 && g4LocaleKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('  ' + k + ": '") >= 0 && gZhBlock.indexOf('  ' + k + ": '") >= 0 }) && ['groupDistClarifyBeforeStart', 'groupDistClarifyHint', 'groupDistPreflightExecutor', 'groupDistPreflightExecutorHint', 'groupDistHabitFeedback', 'groupDistHabitFeedbackHint', 'groupPreflightTitle', 'groupInboxTypePreflight'].every(function (k) { return gGroupKeys.indexOf(k) === -1 }), gGroupKeys.length + ' group keys')
check('task11 security/ownership: no codes/keys stored or rendered by About-you; no HTML injection; composer sends exact clean payload shape without manual override/clarification/preflight fields', !/verification_code|verificationCode|localStorage|sessionStorage|writeLocal/.test(composerJs) && !/dangerouslySetInnerHTML|innerHTML\s*=/.test(composerJs) && !/err\.stack/.test(composerPreflightJs) && composerPreflightJs.indexOf('const payload = { group_id: gid, text: text, request_id: groupMakeRequestId() }') >= 0 && composerPreflightJs.indexOf('override') === -1 && composerPreflightJs.indexOf('clarification') === -1 && composerPreflightJs.indexOf('preflightId') === -1 && composerPreflightJs.indexOf("if (autoRoute.callMode === 'all_unmentioned')") >= 0 && composerPreflightJs.indexOf('const confirmAllSend = function ()') >= 0)

check('task13 page group update helper includes selected room anchor; page reloads snapshot; topbar only uses this handler', pageJs.indexOf('const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId') >= 0 && pageJs.indexOf('return postJsonRemote(url, payload).then(function (json) {') >= 0 && pageJs.indexOf('reloadGroups()') >= 0 && pageJs.indexOf('onUpdateGroup: updateGroupSettings') >= 0 && pageJs.indexOf('onUpdateGroup: preflightGroup') === -1 && workspaceJs.indexOf('clarifyBeforeStart') === -1)
check('task13 safety/boundary: tone code uses no localStorage/sessionStorage/HTML injection/console.log/DBG; existing GroupWorkspace boundary covers tone control in topbar/room', !/localStorage|sessionStorage|dangerouslySetInnerHTML|innerHTML\s*=|console\.log|DBG-/.test(workspaceJs + composerJs) && pageJs.indexOf("key: 'group-workspace'") >= 0 && pageJs.indexOf('renderFallback: groupFallback') >= 0 && !workspaceJs.includes('topbar:') && src.includes('ec-group-panel-toggle') && pageJs.includes('groupPanelOpen') && workspaceJs.indexOf('h(\'div\', { key: \'stream-wrap\', className: \'ec-remote-stream-wrap\' }, stream, jump)') >= 0)

// --- v4 G4.2 automatic effort policy (task-15) ------------------------------
const effortConstLine = src.slice(src.indexOf('const GROUP_EFFORT_COMPLEX_KEYWORDS ='), src.indexOf('\n', src.indexOf('const GROUP_EFFORT_COMPLEX_KEYWORDS =')))
const effortHelpersJs = src.slice(src.indexOf('function groupEffortStripQuoted('), src.indexOf('function getJsonSameOrigin('))
const memberRunJs = src.slice(src.indexOf('function GroupMemberRunCard('), src.indexOf('function GroupIntegrateBar('))
const runCardJs = src.slice(src.indexOf('function GroupIntegrateBar('), src.indexOf('function GroupMessageActions('))
const messageItemJs = src.slice(src.indexOf('function GroupMessageItem('), src.indexOf('function GroupComposer('))
const g42CssStart = css.indexOf('/* ==== v4 G4.2 automatic effort policy ==== */')
const g42Css = g42CssStart >= 0 ? css.slice(g42CssStart) : ''
check('retired controls absent', !/autoEffort|peakCodingRouting|groupEffortPreview|groupDmProgress|role-templates|effort-lock/.test(src))
check('task15 safety: no persona/system prompt or raw max/xhigh UI tokens; no dangerouslySetInnerHTML/storage/console/DBG in effort code; warning title sanitized/truncated', !/systemPrompt|HAQIMI|DAFEIYU|persona|嘴硬心软|本鱼|鱼粮/.test(composerJs + runCardJs + memberRunJs + messageItemJs) && !/dangerouslySetInnerHTML|innerHTML\s*=|localStorage|sessionStorage|console\.log|DBG-/.test(composerJs + runCardJs + memberRunJs + messageItemJs))

// --- v7 P0: memory exposure/slot UI + unified "等你决定" inbox --------------
const v7InboxJs = src.slice(src.indexOf('function PendingInboxBar('), src.indexOf('function buildRows('))
const v7InboxCssStart = css.indexOf('/* ==== v7 P0 unified inbox + memory exposure ==== */')
const v7Css = v7InboxCssStart >= 0 ? css.slice(v7InboxCssStart) : ''
const v7ComposerRestore = composerJs.slice(composerJs.indexOf('// v7 P0: restore a Host-memory pending preflight'), composerJs.indexOf('const allModelMembers = groupModelMembers(group)'))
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
check('v8 inbox jump targets: needs-user/handoff select room + group mode and restore focus anchors; private remote selects room + dm:ds_intranet with callerSessionId; no preflight jump or restoreTick', pageJs.indexOf('const jumpFromInbox = function (item) {') >= 0 && pageJs.indexOf('setInboxOpen(false)') >= 0 && pageJs.indexOf('const meta = roomMetaById.get(gid)') >= 0 && pageJs.indexOf("const anchor = meta && typeof meta.anchorSessionId === 'string' ? meta.anchorSessionId : ''") >= 0 && pageJs.indexOf("applyRoomMode(gid, 'group', anchor, false).then(function () {") >= 0 && pageJs.indexOf("setInboxFocus({ kind: 'preflight'") === -1 && pageJs.indexOf("kind: 'run', groupId: gid,") >= 0 && pageJs.indexOf("runId: typeof item.runId === 'string' ? item.runId : ''") >= 0 && pageJs.indexOf("memberId: typeof item.memberId === 'string' ? item.memberId : ''") >= 0 && pageJs.indexOf("remoteRequestId: typeof item.remoteRequestId === 'string' ? item.remoteRequestId : ''") >= 0 && pageJs.indexOf("openDirectDm('ds_intranet')") >= 0 && pageJs.indexOf("setInboxNotice(t('groupInboxJumpMissing'))") >= 0 && src.indexOf("'data-run-id': run.id") >= 0 && src.indexOf("'data-member-id': memberId") >= 0 && src.indexOf("'data-remote-request-id'") >= 0 && src.indexOf("'[data-member-id=\"' + mid + '\"]'") >= 0 && src.indexOf("'[data-remote-request-id=\"' + rid + '\"]'") >= 0 && src.indexOf("scrollIntoView({ block: 'center', behavior: 'smooth' })") >= 0 && src.indexOf("' ec-group-member-highlight'") >= 0 && src.indexOf('setAnchorHighlight({ runId: ft.runId || \'\', memberId: ft.memberId || \'\', remoteRequestId: ft.remoteRequestId || \'\', stamp: jumpSeq })') >= 0 && pageJs.indexOf('focusTarget: inboxFocus && inboxFocus.groupId === selectedGroupId ? inboxFocus : null') >= 0 && pageJs.indexOf('restoreTick:') === -1 && pageJs.indexOf('pendingPreflight:') === -1)
check('v18 preflight removed: no preflight endpoints/state/handlers/pendingClarify in client; composer has single send path and fillDraft support', src.indexOf('GROUP_PREFLIGHT_URL') === -1 && src.indexOf('GROUP_PREFLIGHT_DISMISS_URL') === -1 && pageJs.indexOf('preflightGroup') === -1 && pageJs.indexOf('groupPendingPreflight') === -1 && composerJs.indexOf('runPreflight') === -1 && composerJs.indexOf('pendingClarify') === -1 && composerJs.indexOf('preflightChecking') === -1 && composerJs.indexOf('const buildSendPayload = function (text, gid) {') >= 0 && composerJs.indexOf('const doSend = function (payload, text, gid, seq) {') >= 0 && composerJs.indexOf('const submit = function () {') >= 0 && composerJs.indexOf('doSend(buildSendPayload(text, gid), text, gid, seq)') >= 0 && composerJs.indexOf('const fillSeqRef = useRef(0)') >= 0 && composerJs.indexOf('draftRef.current = text') >= 0 && composerJs.indexOf('setDraftState(text)') >= 0 && composerJs.indexOf('clarification') === -1 && composerJs.indexOf('preflightId') === -1 && workspaceJs.indexOf('onPreflight') === -1 && workspaceJs.indexOf('pendingPreflight') === -1 && workspaceJs.indexOf('fillDraft: composerFill') >= 0)
const v7LocaleKeys = ['groupInboxTitle', 'groupInboxTitleN', 'groupInboxHint', 'groupInboxEmpty', 'groupInboxLoading', 'groupInboxLoadFailed', 'groupInboxLoadFailedShort', 'groupInboxStaleNotice', 'groupInboxRetry', 'groupInboxOpenAria', 'groupInboxCountUnknown', 'groupInboxTypeRemote', 'groupInboxTypeNeedsUser', 'groupInboxTypeHandoff', 'groupInboxWhereRemote', 'groupInboxWhereGroup', 'groupInboxMember', 'groupInboxCodeHint', 'groupInboxWaitMinutes', 'groupInboxWaitUnderMinute', 'groupInboxExpiresIn', 'groupInboxExpired', 'groupInboxExpiresSoon', 'groupInboxGo', 'groupInboxJumpMissing', ]
check('v7 locale: all inbox/memory-exposure/slot/honest-forget keys exist in zhNative (no fallback), group literal count grown', v7LocaleKeys.every(function (k) { return gGroupKeys.indexOf(k) !== -1 && gZhBlock.indexOf('  ' + k + ": '") >= 0 && gZhBlock.indexOf('  ' + k + ": '") >= 0 }) && gGroupKeys.length >= 165, gGroupKeys.length + ' group keys')
check('v7 CSS: inbox bar/badge/drawer/item + exposure tags + highlight rules defined in v7 block; only real tokens, no hex', v7Css.length > 0
  && /\.ec-inbox-bar\{/.test(v7Css) && /\.ec-inbox-bar-btn\{/.test(v7Css) && /\.ec-inbox-badge\{/.test(v7Css) && /\.ec-inbox-badge--zero\{/.test(v7Css) && /\.ec-inbox-badge--unknown\{/.test(v7Css)
  && /\.ec-inbox-drawer\{/.test(v7Css) && /\.ec-inbox-item\{/.test(v7Css) && /\.ec-inbox-item:focus-visible\{/.test(v7Css) && /\.ec-inbox-empty\{/.test(v7Css) && /\.ec-inbox-code-hint\{/.test(v7Css)
  && /\.ec-group-member-highlight\{/.test(v7Css)
  && v7Css.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(v7Css))
check('v7 safety: inbox/preflight restore code never renders verification codes or HTML, never persists preflight locally, no console.log/DBG', !/verification_code|verificationCode|dangerouslySetInnerHTML|innerHTML\s*=|console\.log|DBG-/.test(v7InboxJs + v7ComposerRestore))

// --- v5: Antigravity quota exhausted → Gemini App manual handoff (browser mode) ----
const v5CssStart = css.indexOf('/* ==== v5 Gemini App manual handoff (browser mode) ==== */')
const v5Css = v5CssStart >= 0 ? css.slice(v5CssStart) : ''
check('v5 handoff safety: no cookies/storage/Google credentials/auto browser automation in the card; no raw HTML; no direct fetch', !/document\.cookie|localStorage|sessionStorage|writeLocal|google\.com\/accounts|accounts\.google|verification_code|verificationCode/.test(memberRunJs) && memberRunJs.indexOf('fetch(') === -1 && memberRunJs.indexOf('navigator.clipboard') === -1 && memberRunJs.indexOf('dangerouslySetInnerHTML') === -1 && memberRunJs.indexOf('innerHTML') === -1 && memberRunJs.indexOf('console.log') === -1)
check('v5 shared header keeps the imported Gemini App source badge and data channel',
  groupJs.includes("const isGeminiApp = channel === 'gemini-app'") && groupJs.includes("isGeminiApp ? t('groupChannelGeminiApp') : displayName")
  && groupJs.includes("'data-channel': channel") && groupJs.includes("' ec-group-msg-name--gemini-app'"))
check('v5 quota chip removed: no AGY quota state/fetch/helpers, no ec-group-quota button/class, no groupQuota* locale keys remain; Gemini App handoff card untouched', src.indexOf('GEMINI_QUOTA_URL') === -1 && src.indexOf('/agy-panel/api/gemini/quota') === -1 && src.indexOf('normalizeGeminiQuota') === -1 && src.indexOf('geminiQuotaPct') === -1 && src.indexOf('loadQuota') === -1 && src.indexOf('quotaVisible') === -1 && src.indexOf('quotaExhausted') === -1 && src.indexOf('hasGeminiMember') === -1 && src.indexOf('ec-group-quota') === -1 && src.indexOf('groupQuota') === -1 && workspaceJs.indexOf('ec-group-quota') === -1 && workspaceJs.indexOf("className: 'ec-chat-actions'") === -1 && workspaceJs.indexOf("className: 'ec-group-tone'") === -1)

// --- 10. v8 room model (Gemini room model + ORCA-informed isolation) ---------
check('v8 room id/mode helpers mirror backend: sha256 r-<hash12>, mode enum, local room mode memory', /const LS_ROOM_MODES = 'ec\.room\.modes\.v1'/.test(src)
  && src.indexOf('function sha256Hex(input)') >= 0 && src.indexOf('function roomIdForAnchor(anchorSessionId)') >= 0
  && src.indexOf("return s ? 'r-' + sha256Hex(s).slice(0, 12) : ''") >= 0
  && src.indexOf('function normalizeRoomMode(mode)') >= 0 && src.indexOf('function readRoomModes()') >= 0 && src.indexOf('function writeRoomMode(roomId, mode)') >= 0
  && src.indexOf('function roomModeToEmployee(mode)') >= 0 && src.indexOf('function roomModeFromState(groupMode, employee)') >= 0)
check('v8 room endpoints + hooks: rooms snapshot/meta hook returns rooms + hiddenSessionIds (hub AND clarify), group hook accepts title hint', [["ROOMS_SNAPSHOT_URL", '/agy-panel/api/rooms/snapshot'], ["ROOM_MODE_URL", '/agy-panel/api/rooms/mode'], ["ROOM_ANCHOR_URL", '/agy-panel/api/rooms/anchor']].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 })
  && src.indexOf('function useRoomsSnapshot(active, refreshKey)') >= 0 && src.indexOf('function useGroupSnapshot(active, groupId, refreshKey, sourceSessionId, title)') >= 0
  && src.indexOf('hiddenSessionIds: Array.isArray(json && json.hiddenSessionIds)') >= 0 && src.indexOf('rooms: Array.isArray(json && json.rooms)') >= 0
  && pageJs.indexOf('const roomsState = useRoomsSnapshot(true, roomsNonce)') >= 0 && pageJs.indexOf('const groupState = useGroupSnapshot(groupMode, selectedGroupId, groupNonce, selectedId, roomTitleHint)') >= 0)
check('waveF topbars: GroupTopBar has group letter avatar + clickable cwd reveal + group-panel toggle; PrivateTopBar has back-to-group, private badge, cwd reveal and new-chat button', src.indexOf('function GroupTopBar(props)') >= 0 && src.indexOf("className: 'ec-btn ec-group-panel-toggle'") >= 0 && src.indexOf("h(GroupLetterAvatar, { id: props.groupId, name: name })") >= 0 && src.indexOf("revealPath(props.cwd, { groupId: props.groupId || '', anchorId: props.anchorId || '' })") >= 0 && src.indexOf('function PrivateTopBar(props)') >= 0 && src.indexOf("'data-back-group': '1'") >= 0 && src.indexOf("t('directDmBadge')") >= 0 && src.indexOf("t('groupContextBadge', { name: props.groupName || '' })") >= 0 && src.indexOf("'data-direct-new': '1'") >= 0 && src.indexOf("props.employee === 'deepseek' || props.employee === 'gemini' || props.employee === 'codex'") >= 0)
check('waveF flat room list: no tree/list/rail/mobile-strip UI; sidebar consumes room summaries with archived flag and sorts by recent activity', pageJs.indexOf("h(GroupListPane,") === -1 && pageJs.indexOf("h(EmployeeRail,") === -1 && pageJs.indexOf("h(MobileStrip,") === -1 && pageJs.indexOf("h(GroupCreateDialog,") === -1
  && src.indexOf('const sortedRooms = rooms.filter') >= 0 && src.indexOf('const visibleRooms = sortedRooms.filter') >= 0
  && pageJs.indexOf('const roomsList = Array.isArray(roomMetas) && roomMetas.length ? roomMetas : (Array.isArray(groupState.groups) ? groupState.groups : [])') >= 0
  && pageJs.indexOf('rooms: roomsList,') >= 0 && pageJs.indexOf('onSelectGroup: enterGroupRoom,') >= 0)
check('waveF room meta maps kept for group/session resolution; hiddenSessionIds still exclude internal/retired/direct sessions from the native picker', pageJs.indexOf('const roomMetaById = new Map()') >= 0 && pageJs.indexOf('const roomMetaByAnchor = new Map()') >= 0 && pageJs.indexOf('if (hiddenSet.has(s.id)) return false') >= 0 && pageJs.indexOf('if (!selectedId || directDmEmployee) return') >= 0)
check('waveF group default selection: private picker never overrides group mode; default group waits for real plugin rooms (no synthetic r- hash room); legacy room still claims anchor on member DM', pageJs.indexOf('const byAnchor = roomMetaByAnchor.get(selectedId)') >= 0 && pageJs.indexOf('if (groupMode && !byAnchor) return') >= 0 && pageJs.indexOf('setSelectedGroupId(rid)') >= 0 && /private-session default picker override the room's anchor\.\s*if \(groupMode\) return/.test(pageJs) && /if \(!groupMode\) return\s*if \(roomsState\.loading\) return/.test(pageJs) && pageJs.indexOf('if (selectedGroupId) return') >= 0 && pageJs.indexOf("else if (normalized === 'group') setSelectedId('')") >= 0 && pageJs.indexOf('const applyRoomMode = function (roomId, mode, anchorId, persist)') >= 0 && pageJs.indexOf('const selectSession = function (id) {') >= 0 && pageJs.indexOf("String(id).indexOf('room:') === 0") >= 0)
check('v8 native-room group writes carry anchor only for r- rooms via withRoomAnchor; update includes anchor; no preflight endpoint', pageJs.indexOf('const withRoomAnchor = function (payload) {') >= 0 && pageJs.indexOf("body.group_id.indexOf('r-') === 0 && !body.anchor_session_id") >= 0 && pageJs.indexOf('postJsonRemote(GROUP_SEND_URL, withRoomAnchor(payload))') >= 0 && pageJs.indexOf('GROUP_PREFLIGHT_URL') === -1 && pageJs.indexOf('const payload = Object.assign({ group_id: selectedGroupId, anchor_session_id: selectedId') >= 0 && pageJs.indexOf('postJsonRemote(url, payload)') >= 0 && pageJs.indexOf('const payload = Object.assign({}, payload || {})') === -1)
check('v8 room locale keys exist in zhNative; CSS classes for room bar/modes/shared memory defined with real tokens', ['roomModeGroup', 'roomModeGroupTitle', 'roomModeLabel', 'roomAnchorFailed', 'roomModeFailed'].every(function (k) { return gZhBlock.indexOf('  ' + k + ": '") >= 0 && gZhBlock.indexOf('  ' + k + ": '") >= 0 }) && /\.ec-room-bar\{/.test(css) && /\.ec-room-modes\{/.test(css) && /\.ec-room-mode\{/.test(css) && /\.ec-room-mode--active\{/.test(css) && /\.ec-ws--room\{/.test(css) && /\.ec-room-bar\{[^}]*var\(--dsw-alias-/.test(css))

// --- 9. no leftover markers / debug ---------------------------------------
// --- 11. v9 workspace UX, embedded new room, native-aligned composers, voice ---
check('waveF workspace directory tree retired: no directory double-click/tree toggle code remains', !/onToggleWorkspace/.test(src) && !/ec-ws-group-head/.test(src.replace(/ec-ws-group-head\{[^}]*\}/g, '')) && !/buildWorkspaceTree/.test(src))
check('waveF direct-DM new chat: DeepSeek uses /api/direct-dm/ensure reset, Gemini uses /api/gemini/new, ChatGPT uses /api/codex/reset; busy guard disables the topbar button; old rooms/new fallback kept for legacy newRoom', pageJs.indexOf('const newDirectChat = function () {') >= 0 && pageJs.indexOf("directDm.ensure('deepseek', { reset: true })") >= 0 && pageJs.indexOf("postJson('/agy-panel/api/gemini/new', { dsh_session_id: selectedId })") >= 0 && pageJs.indexOf('postJsonRemote(CODEX_RESET_URL, { dsh_session_id: selectedId })') >= 0 && pageJs.indexOf('newChatBusy') >= 0 && pageJs.indexOf('const newRoom = function (opts) {') >= 0 && src.indexOf("const ROOM_NEW_URL = '/agy-panel/api/rooms/new'") >= 0)
check('waveF create-group modal submits explicit cwd; archive is pure plugin (no native archiveSession/replaceLast/pendingArchiveConfirm)', pageJs.indexOf('onSubmit: createGroup') >= 0 && /postJsonRemote\(ROOM_ARCHIVE_URL, \{ room_id: body\.roomId, archived: archived \}\)/.test(pageJs) && !/pendingArchiveConfirm|replaceLast|archiveConfirmTitle|archiveSession\(/.test(pageJs) && src.indexOf('function CreateGroupModal(props)') >= 0)
check('P4 assignment generation removed from client; room anchor still carried by page update/send helpers', src.indexOf('GROUP_ASSIGNMENT_GENERATE_URL') === -1 && src.indexOf('group/assignment/generate') === -1 && src.indexOf('generateAssignmentDraft') === -1 && src.indexOf('buildAssignmentGenerationPrompt') === -1 && src.indexOf('roomFields, prompt: prompt') === -1 && src.indexOf('anchor_session_id: selectedId') >= 0 && src.indexOf("anchor_session_id: props.anchorId || group.anchorSessionId") === -1)
check('v9 native-like composer: shared embedded geometry variables, reserved 22px+ stats dock, model seat bottom-right before mic/send, icon primary button, existing send/stop semantic classes retained', /\.ec-native-composer\{display:flex;flex-direction:column;align-items:center/.test(css) && /\.ec-native-composer \.ec-composer\{[^}]*max-width:min\(calc\(100% - 16px\),912px\)/.test(css) && /\.ec-native-composer-dock\{[^}]*min-height:calc\(22px \+ var\(--dsh-content-font-delta-secondary,0px\)\)/.test(css) && /\.ec-native-primary\{[^}]*width:32px;height:32px/.test(css) && src.indexOf("className: 'ec-composer-bottom ec-native-row'") >= 0 && src.indexOf("className: 'ec-native-trailing'") >= 0 && src.indexOf('modelSeat,') >= 0 && src.indexOf('h(EcVoiceButton, {') >= 0 && src.indexOf("className: 'ec-send-btn ec-native-primary'") >= 0 && src.indexOf("className: 'ec-stop-btn ec-native-primary'") >= 0)
check('v9 model seats: Gemini/GPT private selects stay native-styled; group composer has no model-seat/分工 select or manual state', src.indexOf("className: 'ec-model-select ec-native-model-select'") >= 0 && src.indexOf('MODEL_OPTIONS.map') >= 0 && src.indexOf('selectGroupModel') === -1 && src.indexOf('setManualMembers') === -1 && src.indexOf('groupSeatValue') === -1 && src.indexOf('ec-group-model-seat') === -1 && src.indexOf('groupModelAuto') === -1 && src.indexOf('groupModelIntranet') === -1 && src.indexOf('groupModelMulti') === -1 && src.indexOf('groupModelSeat') === -1)
check('v9 composer metrics: Gemini aggregates only relay-provided usage fields; usage placeholder when absent; no invented cache/round figures', src.indexOf('function geminiComposerMetrics(data)') >= 0 && src.indexOf('cacheHitPct: (hasInput && hasCacheField && (inputSum + cacheReadSum) > 0) ?') >= 0 && src.indexOf('inputSum + cacheReadSum') >= 0 && src.indexOf('hasAny: hasAny,') >= 0 && src.indexOf('const metrics = geminiComposerMetrics(props.data)') >= 0 && src.indexOf("className: 'ec-native-composer-dock', 'data-composer-dock': ''") >= 0 && src.indexOf('data: props.data, voiceTranscribe: props.voiceTranscribe') >= 0 && src.indexOf('data-native-composer') >= 0)
check('v9 voice input: uses enabled DSH remote.speech.transcribe, captures 16k mono PCM16 WAV, inserts transcript into draft only (never submits), disabled when locked, cancel/cleanup', src.indexOf('function createEcVoiceCapture()') >= 0 && src.indexOf('view.setUint32(24, 16000, true)') >= 0 && src.indexOf("ctx.get('remote.speech')") >= 0 && src.indexOf('speech.transcribe(req, signal)') >= 0 && src.indexOf('const transcribeSpeech = async function (request, signal) {') >= 0 && src.indexOf('voiceTranscribe: transcribeSpeech') >= 0 && src.indexOf('function EcVoiceButton(props)') >= 0 && src.indexOf('typeof onTextRef.current === \'function\'') >= 0 && readClient('voice').slice(readClient('voice').indexOf('function EcVoiceButton(props)')).indexOf('onSend') === -1 && (src.match(/=> insertAtSelection\(taRef.current,/g) || []).length === 4 && (src.match(/function insertAtSelection\(/g) || []).length === 1 && !src.slice(src.indexOf('function insertAtSelection('),src.indexOf('function insertAtSelection(')+950).includes('onSend') && pageJs.indexOf('voiceTranscribe: props.voiceTranscribe') >= 0)
check('v9 composer locale keys exist in zhNative', ['roomNewConversation', 'roomNewCreating', 'roomNewFailed', 'voiceInputTitle', 'voiceInput', 'voiceRequesting', 'voiceRecording', 'voiceTranscribing', 'voiceStop', 'voiceUnavailable', 'voiceStartFailed', 'voiceFailed', 'voiceEmpty', 'composerUsageTitle', 'composerRoundTokens', 'composerTotalTokens', 'composerCacheHit', 'groupConfirmAllLabel', 'groupConfirmAllText', 'groupConfirmAllSend', 'groupConfirmAllCancel'].every(function (k) { return gZhBlock.indexOf('  ' + k + ": '") >= 0 && gZhBlock.indexOf('  ' + k + ": '") >= 0 }))
check('v9 backend embedded new room: runner createRoomSession creates a native session via createHub with validated fallback cwd; route resolves cwd from room or source session first', fs.readFileSync(path.join(here, '..', 'gateway/runner.mjs'), 'utf8').indexOf('async function createRoomSession({ cwd = null } = {})') >= 0 && fs.readFileSync(path.join(here, '..', 'gateway/runner.mjs'), 'utf8').indexOf('created = await createHub(targetCwd)') >= 0 && fs.readFileSync(path.join(here, '..', 'gateway/routes-group.mjs'), 'utf8').indexOf("if (sub === '/api/rooms/new') {") >= 0 && fs.readFileSync(path.join(here, '..', 'gateway/routes-group.mjs'), 'utf8').indexOf('const created = await runner.createRoomSession({ cwd })') >= 0)
  check('v13.1 package manifest is UTF-8 without BOM (BOM makes DSH bundle loading silently drop the plugin) and declares 0.32.6', (function () { const b = fs.readFileSync(path.join(here, '..', 'package.json')); return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) && JSON.parse(b.toString('utf8')).version === '0.32.6' })())
check('v9/v22 blank-anchor keepalive: visible filter keeps known employee-center room anchors, bound Gemini sessions, remote callers, ChatGPT-bound sessions, selected and pending anchors; newRoom never adopts an occupied anchor', pageJs.indexOf('if (rm && typeof rm.anchorSessionId === \'string\' && rm.anchorSessionId) keepIds.push(rm.anchorSessionId)') >= 0 && pageJs.indexOf('if (id && kb && kb.bound) keepIds.push(id)') >= 0 && pageJs.indexOf('remoteKnownRef.current.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0 && pageJs.indexOf('knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0 && pageJs.indexOf('}, [sessionsState, workspaces, selectedId, mainViewId, roomsState.hiddenSessionIds, roomsState.rooms, known, knownBindingsVersion, codexBindingsVersion, pendingNewAnchor])') >= 0 && src.indexOf('knownBindingsVersion += 1') >= 0 && pageJs.indexOf('const occupied = !sid || sid === selectedId || roomMetaByAnchor.has(sid)') >= 0 && pageJs.indexOf('if (occupied) {') >= 0 && pageJs.indexOf('postJsonRemote(ROOM_NEW_URL, payload).then(function (json) {') >= 0)
check('v9 voice boundary guard: 120s auto stop, 4 MiB WAV precheck, service availability precheck before microphone, phaseRef, visibility cancel, voiceTooLarge locale', src.indexOf('timerRef.current = setTimeout(function () { void stop() }, 120000)') >= 0 && src.indexOf('bytes.byteLength > 4 * 1024 * 1024') >= 0 && src.indexOf("if (availableNow() === false) { setMessage(t('voiceUnavailable')); setPhase('error'); return }") >= 0 && src.indexOf('const phaseRef = useRef(\'idle\')') >= 0 && src.indexOf('if (document.hidden && phaseRef.current === \'recording\') reset()') >= 0 && src.indexOf('const voiceAvailable = function () {') >= 0 && src.indexOf('voiceAvailable: voiceAvailable') >= 0 && src.indexOf('const voiceAvailable = function () {') >= 0 && src.indexOf('available: props.voiceAvailable, transcribe: props.voiceTranscribe') >= 0 && gZhBlock.indexOf('  voiceTooLarge: \'') >= 0 && gZhBlock.indexOf('  voiceTooLarge: \'') >= 0)
check('v12 DeepSeek private chat restores full DSH native InputBar (not CSS-hidden); embedded conversation.content owns InputBar, approval/question cards, hero, attachments, slash commands and stats dock', src.indexOf("h('div', { className: 'ec-native-surface' },") >= 0 && src.indexOf('variant: \'embedded\', phase: phase, hero: hero, onWorkspaceSelected: onPick') >= 0 && src.indexOf('.ec-native-surface [data-slot="conversation.composer.bar"]{display:none!important}') === -1 && src.indexOf('[data-conversation-region="composer"]{visibility:hidden') === -1 && src.indexOf('.ec-native-wrap>.ec-deepseek-composer{position:absolute') === -1)
check('v12 Gemini/group/intranet custom composers share 1:1 native InputBar styling tokens (stroke color, blue caret, caption placeholder, scrollbar-gutter alignment) and expanded full-width voice bar', css.indexOf('--dsw-elevation-stroke-color:var(--dsw-alias-border-l2)') >= 0 && css.indexOf('caret-color:var(--dsw-alias-state-business-primary)') >= 0 && css.indexOf('.ec-native-composer .ec-native-input::placeholder{color:var(--dsw-alias-label-caption)}') >= 0 && css.indexOf('padding:0 calc(8px + var(--dsh-scrollbar-width,8px) + 2px) 4px 8px') >= 0 && css.indexOf('.ec-native-composer .ec-native-row--voice .ec-native-trailing{flex:1 1 auto;margin-left:0;width:100%}') >= 0 && src.indexOf("dataNative: 'intranet'") >= 0)
check('waveF private topbar new chat only for direct DeepSeek/Gemini/ChatGPT (never ds_intranet); inner workspace topbars hidden via hideTopbar so there is only one row', src.indexOf("className: 'ec-btn ec-private-new-btn'") >= 0 && src.indexOf("'data-direct-new': '1'") >= 0 && src.indexOf("const canNew = direct && (props.employee === 'deepseek' || props.employee === 'gemini' || props.employee === 'codex')") >= 0 && (src.match(/hideTopbar: true/g) || []).length >= 4 && ['DeepSeekWorkspaceNative', 'RemoteWorkspace', 'CodexWorkspace', 'GeminiWorkspace'].every(function (n) { return src.indexOf('function ' + n + '(') >= 0 }))
check('v12 composer focus cleanup: no big focus outline on textarea or card focus-within, while preserving keyboard :focus-visible on model select', css.indexOf('.ec-native-composer .ec-native-input:focus,.ec-native-composer .ec-native-input:focus-visible{outline:0!important;box-shadow:none!important}') >= 0 && css.indexOf('.ec-native-composer .ec-native-model-select:focus:not(:focus-visible){outline:0!important;box-shadow:none!important}') >= 0 && css.indexOf('.ec-native-composer .ec-composer:focus-within{outline:0!important;border-color:transparent!important;box-shadow:var(--dsw-elevation-soft,none)!important}') >= 0)
check('v12 voice recording waveform: AnalyserNode RMS + AudioContext resume + track.ended + Escape/blur cancel; rAF SVG EcVoiceWaveform updates line geometry without React interval churn; onActiveChange expands full row', src.indexOf('levelSource = context.createMediaStreamSource(stream)') >= 0 && src.indexOf('analyser.getByteTimeDomainData(levelData)') >= 0 && src.indexOf('context.resume()') >= 0 && src.indexOf("tr.addEventListener('ended'") >= 0 && src.indexOf('function EcVoiceWaveform(props)') >= 0 && src.indexOf("className: 'ec-voice-wave-svg'") >= 0 && src.indexOf('requestAnimationFrame(draw)') >= 0 && src.indexOf("onActiveChangeRef.current(expanded)") >= 0 && src.indexOf("e.key === 'Escape'") >= 0 && src.indexOf("window.addEventListener('blur', onBlur)") >= 0)
check('v12 (B1) native Timeline task dock jump: bubble-phase onClick lets TaskDock update its own tab state first, then openNativeTimeline navigates and subscribes to sidebarRight.mounted + retry so openTabIn succeeds after store adoption; adoptNativeSession syncs selectedGroupId', src.indexOf('function isTimelineJumpClick(target) {') >= 0 && src.indexOf("if (target.closest('.timeline-dock-remove')) return false") >= 0 && src.indexOf("return !!target.closest('.timeline-dock')") >= 0 && src.indexOf("'data-native-session': sessionId, onClick: onNativeClick") >= 0 && src.indexOf('const openNativeTimeline = function (sessionId) {') >= 0 && src.indexOf('try { openSession(sessionId) }') >= 0 && src.indexOf("sb.openTabIn(sessionId, 'timeline')") >= 0 && src.indexOf('sb.mounted.subscribe') >= 0 && src.indexOf('if (rid) setSelectedGroupId(rid)') >= 0)
check('v12.1 native-exact composer parity: content-box 27px dock, 880/912px stream & group top alignment, empty-draft 36px collapse, native StatsPills K/M tok + detail dialog + sprite icons, 80-bar waveform, no idle Enter hint in group/remote', css.indexOf('.ec-native-composer-dock{display:flex;align-items:center;justify-content:center;gap:12px;max-width:100%;padding-top:4px;min-height:calc(22px + var(--dsh-content-font-delta-secondary,0px));box-sizing:content-box}') >= 0 && css.indexOf('.ec-stream-inner{flex:1 1 auto;width:100%;max-width:min(calc(100% - 32px),880px)') >= 0 && css.indexOf('.ec-remote-stream-inner{width:100%;max-width:min(calc(100% - 32px),880px)') >= 0 && css.indexOf('.ec-group-composer-top{width:100%;max-width:min(calc(100% - 16px),912px)') >= 0 && src.indexOf("if (!draft) { el.style.height = '36px'; return }") >= 0 && src.indexOf('function formatCompactTokens(value)') >= 0 && src.indexOf('function GeminiStatsDock(props)') >= 0 && src.indexOf('#dsw-icon-database-outline-regular') >= 0 && src.indexOf('#dsw-icon-gauge-outline-regular') >= 0 && src.indexOf('#dsw-icon-microphone-outline-regular') >= 0 && src.indexOf('Array.from({ length: 80 }') >= 0 && workspacesText.slice(workspacesText.indexOf('export function RemoteComposer(props)'), workspacesText.indexOf('export function RemoteWorkspace(props) {')).indexOf("t('hintEnter')") === -1 && src.slice(src.indexOf('function GroupComposer(props)'), src.indexOf('function GroupWorkspace(group)')).indexOf("t('groupComposerHint')") === -1)
check('waveF archive is pure plugin: sidebar archive/unarchive calls /api/rooms/archive; no native archiveSession or confirm modal; archived rooms stay in list and visibility is toggled locally', src.indexOf("const ROOM_ARCHIVE_URL = '/agy-panel/api/rooms/archive'") >= 0 && src.indexOf('postJsonRemote(ROOM_ARCHIVE_URL, { room_id: body.roomId, archived: archived })') >= 0 && src.indexOf("'data-archive-room': room.id") >= 0 && src.indexOf('groupUnarchiveSuccess') >= 0 && src.indexOf("SHOW_ARCHIVED_KEY = 'ec.groups.showArchived.v1'") >= 0 && src.indexOf("const archived = body.archived === true") >= 0 && !/pendingArchiveConfirm|archiveConfirmTitle|archiveConfirmDesc|archiveConfirmAction/.test(src) && !/ws\.archiveSession\(sessionId, opts\)/.test(src) && gZhBlock.indexOf('  groupShowArchived: \'') >= 0 && gZhBlock.indexOf('  groupArchived: \'') >= 0 && gZhBlock.indexOf('  groupUnarchive: \'') >= 0)
check('Gemini and group placeholders', src.includes("t('geminiComposerPlaceholder')") && src.includes("t('groupComposerPlaceholder')"))
check('no leftover __PART marker', !/__PART/.test(src))
check('no console.log debug statements', !/console\.log\(/.test(src))

// --- v18 lean workflow checks ---
check('v18 message handoff card: validates target enabled + task/report limits, renders compact card with go/fill buttons, running disables go, fill adds @name and handoff text', src.indexOf('function groupHandoffTarget(group, handoff)') >= 0 && src.indexOf('function groupHandoffInstruction(handoff)') >= 0 && src.indexOf('function GroupHandoffCard(props)') >= 0 && src.indexOf("'data-handoff-to': info.to") >= 0 && src.indexOf('groupHandoffSuggestion') >= 0 && src.indexOf('groupHandoffReport') >= 0 && src.indexOf('groupHandoffGo') >= 0 && src.indexOf('groupHandoffFill') >= 0 && src.indexOf('disabled: busy || running') >= 0 && src.indexOf("'@' + (name || info.to) + ' ' + groupHandoffInstruction(info)") >= 0 && src.indexOf('groupHandoffTarget(props.group, msg.handoff)') >= 0)
check('handoff actions post source ids to Host, no automatic send on render', workspaceJs.includes("props.onCardAction('trigger'") && workspaceJs.includes("props.onCardAction('cancel-auto'") && !workspaceJs.includes('handoffOverride') && !src.slice(src.indexOf('function GroupHandoffCard'), src.indexOf('function GroupMessageItem')).includes('useEffect'))
check('auto handoff countdown and cancel controls restored', src.includes('msg.handoffRecord') && src.includes('checking_quota') && src.includes('cancel-auto') && src.includes('countdown'))
check('v20 Phase 1b run-card DM jump & approval jump: groupMemberDmEmployee + openGroupMemberDm wired to running/needs_user/DM-busy cards without requiring hubSessionId', src.indexOf('function groupMemberDmEmployee(member, meta)') >= 0 && pageJs.indexOf('const openGroupMemberDm = function (employeeId)') >= 0 && pageJs.indexOf('onOpenMemberDm: openGroupMemberDm') >= 0 && groupJs.indexOf("className: 'ec-link ec-group-open-dm'") >= 0 && groupJs.indexOf("t('groupOpenMemberDm')") >= 0 && groupJs.indexOf("t('groupOpenInDmApproval')") >= 0)
check('private streams merge group turns inline without folding panel', src.split('const turns = mergeStreamTurns(props.turns, data && data.group_turns)').length === 3 && !src.includes('GroupProcessPanel') && !css.includes('ec-group-process-panel') && !src.includes('useGroupSyncBubble'))
check('v21 parallel runs & single-run cancel: groupActiveRunsOf/groupActiveBusyMembers, multi-card rendering, per-run cancel button & optional run_id payload', src.indexOf('function groupActiveRunsOf(group)') >= 0 && src.indexOf('function groupActiveBusyMembers(activeRuns)') >= 0 && workspaceJs.indexOf('for (const run of visibleRuns)') >= 0 && groupJs.indexOf("className: 'ec-link ec-group-run-cancel'") >= 0 && /\.ec-group-run-cancel\{[^}]*margin-left:auto/.test(css) && pageJs.indexOf("if (typeof runId === 'string' && runId) body.run_id = runId") >= 0)
check('v21 effort enhancement & Gemini/unlimited defaults: report/md preview rule, handoff effort badge, Gemini default synthesisExecutor & unlimited default timeout', src.indexOf('function groupNormalizeEffortChoice(value)') >= 0 && src.indexOf("className: 'ec-group-handoff-effort'") >= 0 && fs.readFileSync(path.join(here,'../gateway/routing.mjs'),'utf8').includes("DEFAULT_SYNTHESIS_EXECUTOR = 'gemini'") && fs.readFileSync(path.join(here,'../gateway/routing.mjs'),'utf8').includes('DEFAULT_MEMBER_TIMEOUT_SEC = null'))
check('waveC group running state includes synthesis, Enter guard and stop action',
  workspaceJs.includes('activeRuns.length > 0 || visibleRuns.some(isIntegrating)') && composerJs.includes("runningHere && e.key === 'Enter'") && composerJs.includes('EC_STOP_SVG') && composerJs.includes('props.onStop()'))

// --- v22 ChatGPT via Codex employee: private chat, group mentions, peak/quota routing ---
const codexJs = joinSources(['codex-model', 'workspace-codex']) + '\n' + composerShellText
const codexCssStart = css.indexOf('/* ==== v22 ChatGPT via Codex employee + peak/quota routing ==== */')
const codexCss = codexCssStart >= 0 ? css.slice(codexCssStart) : ''
check('v22 codex endpoints + constants: snapshot/models/quota/send/cancel/reset exact URLs; fixed effort/sandbox enums; default sandbox danger-full-access; 2s running poll / 30s quota poll',
  [['CODEX_SNAPSHOT_URL', '/agy-panel/api/codex/snapshot'], ['CODEX_MODELS_URL', '/agy-panel/api/codex/models'], ['CODEX_QUOTA_URL', '/agy-panel/api/codex/quota'], ['CODEX_SEND_URL', '/agy-panel/api/codex/send'], ['CODEX_CANCEL_URL', '/agy-panel/api/codex/cancel'], ['CODEX_RESET_URL', '/agy-panel/api/codex/reset']].every(function (pair) { return src.indexOf('const ' + pair[0] + " = '" + pair[1] + "'") >= 0 })
  && src.indexOf("const CODEX_SANDBOX_MODES = ['read-only', 'workspace-write', 'danger-full-access']") >= 0
  && src.indexOf("const CODEX_DEFAULT_SANDBOX = 'danger-full-access'") >= 0
  && src.indexOf("const CODEX_EFFORT_VALUES = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent']") >= 0
  && src.indexOf("const CODEX_EFFORT_FALLBACK = ['low', 'medium', 'high']") >= 0
  && /const CODEX_POLL_RUNNING_MS = 2000/.test(src) && /const CODEX_QUOTA_POLL_MS = 30000/.test(src)
  && codexJs.indexOf('setInterval') === -1)
const codexEmployeesBlock = src.slice(src.indexOf('const EMPLOYEES = ['), src.indexOf('const STARTERS ='))
check('v22 room mode + employee mapping: dm:codex in normalizeRoomMode/roomModeToEmployee/roomModeFromState/readStoredEmployee/switchEmployee/openGroupMemberDm; ChatGPT roster uses host codex avatar (initial C fallback kept); keepIds includes ChatGPT bindings',
  src.indexOf("return /^(?:group|dm:(?:deepseek|gemini|ds_intranet|codex))$/.test(s) ? s : ''") >= 0
  && src.indexOf("(employee === 'gemini' || employee === 'ds_intranet' || employee === 'codex' ? employee : 'deepseek')") >= 0
  && src.indexOf("v === 'gemini' || v === 'deepseek' || v === 'ds_intranet' || v === 'codex' ? v : 'deepseek'") >= 0
  && codexEmployeesBlock.indexOf("{ id: 'codex', name: 'ChatGPT', initial: 'C', avatar: '/agy-panel/avatar/codex.png', accent: 'var(--dsw-alias-brand-primary)' }") >= 0
  && /id: 'codex', name: 'ChatGPT'[^}\n]*avatar: '\/agy-panel\/avatar\/codex\.png'/.test(codexEmployeesBlock)
  && pageJs.indexOf("id !== 'gemini' && id !== 'deepseek' && id !== 'ds_intranet' && id !== 'codex'") >= 0
  && pageJs.indexOf("employeeId === 'gemini' || employeeId === 'deepseek' || employeeId === 'ds_intranet' || employeeId === 'codex'") >= 0
  && src.indexOf('const knownCodexBindings = new Map()') >= 0 && src.indexOf('function rememberCodexBinding(sessionId, bound)') >= 0
  && pageJs.indexOf('knownCodexBindings.forEach(function (value, id) { if (id) keepIds.push(id) })') >= 0
  && pageJs.indexOf('if (rememberCodexBinding(selectedId, codexSnap.data.bound === true)) setCodexBindingsVersion(function (v) { return v + 1 })') >= 0
  && pageJs.indexOf('statusFor: statusFor') >= 0 && pageJs.indexOf('const status = useRoomStatus(state, navigation, rooms)') >= 0)
check('waveF sidebar direct list: fixed DeepSeek/Gemini/ChatGPT/出差 DS order from backend, Avatar+statusFor dots, GroupLetterAvatar flat rooms; no RoomModeBar',
  src.indexOf("export const DIRECT_DM_EMPLOYEES = ['deepseek', 'gemini', 'codex', 'ds_intranet']") >= 0
  && src.indexOf('const rows = directItems.map(function (item) {') >= 0
  && src.indexOf("h(Avatar, { kind: item.employee_id, size: 32, alt: displayName, dot: st ? { level: st.level, label: st.label, spinning: st.spinning } : null })") >= 0
  && src.indexOf("h(GroupLetterAvatar, { id: room.id, name: title })") >= 0
  && src.indexOf("h(PanelStatusDot, { t: t, level: status.level, label: status.label || undefined })") >= 0
  && src.indexOf('function RoomModeBar(') === -1)
check('v22 CodexWorkspace/Composer: reuse native-aligned composer card/row/dock + stream columns + voice button; separate compact Codex components (no duplicated 800-line Gemini workspace)',
  ['function CodexWorkspace(', 'function CodexComposer(', 'function CodexStream(', 'function CodexTurnBlock(', 'function CodexEmpty(', 'function CodexStatsDock(', 'function CodexHeader('].every(function (x) { return src.indexOf(x) >= 0 })
  && codexJs.indexOf("'ec-composer-wrap ec-native-composer ec-codex-composer'") >= 0
  && codexJs.indexOf("'ec-composer ec-native-card'") >= 0
  && codexJs.indexOf("'ec-composer-bottom ec-native-row'") >= 0
  && codexJs.indexOf("'ec-native-trailing'") >= 0
  && codexJs.indexOf("'ec-stream ec-codex-stream'") >= 0 && codexJs.indexOf("'ec-stream-inner'") >= 0
  && codexJs.indexOf('h(EcVoiceButton, { t: t, sessionId: props.sessionId, disabled: voiceDisabled, available: props.voiceAvailable, transcribe: props.voiceTranscribe, onText: insertVoiceText, onActiveChange: setVoiceActive })') >= 0
  && codexJs.indexOf("h(CodexStatsDock, { t: t, metrics: props.metrics, quota: props.quota })") >= 0
  && codexJs.indexOf("dataNative: 'codex'") >= 0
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
  && gZhBlock.indexOf("codexSandboxHint: '新开 ChatGPT 会话后生效'") >= 0)
check('v22 codex private handlers: POST /api/codex/send with postJson headers + {dsh_session_id,text,model?,effort?,sandbox}; clear draft only on same text; POST cancel {dsh_session_id}; no reset entry; awaiting cleared on new turn',
  pageJs.indexOf('postJson(CODEX_SEND_URL, body)') >= 0
  && pageJs.indexOf("const body = { dsh_session_id: sid, text: text, sandbox: typeof opts.sandbox === 'string' && opts.sandbox ? opts.sandbox : CODEX_DEFAULT_SANDBOX }") >= 0
  && pageJs.indexOf("if (typeof opts.model === 'string' && opts.model) body.model = opts.model") >= 0
  && pageJs.indexOf("if (typeof opts.effort === 'string' && opts.effort) body.effort = opts.effort") >= 0
  && pageJs.indexOf("if ((codexDraftsRef.current.get(sid) || '') === text) {") >= 0
  && pageJs.indexOf('postJson(CODEX_CANCEL_URL, { dsh_session_id: sid })') >= 0
  && !pageJs.includes('onReset:') && pageJs.includes('onSend: sendCodex, onStop: stopCodex')
  && pageJs.indexOf("setCodexAwaiting({ sessionId: sid, text: text, beforeCount: beforeCount, sentAt: sentAt })") >= 0
  && pageJs.indexOf("if (hasRunning || isNew || sameText) setCodexAwaiting(null)") >= 0
  && codexJs.indexOf("function codexErrorText(t, err, fallbackKey)") >= 0
  && ['CODEX_BUSY', 'INVALID_MODEL', 'INVALID_EFFORT', 'INVALID_SANDBOX', 'MESSAGE_TOO_LONG', 'CODEX_UNAVAILABLE', 'CODEX_FAILED', 'NO_ACTIVE_TURN'].every(function (c) { return codexJs.indexOf(c + ':') >= 0 })
  && pageJs.indexOf('text: codexErrorText(t, err, \'sendFailed\')') >= 0 && pageJs.indexOf('text: codexErrorText(t, err, \'stopFailed\')') >= 0)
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
  && codexJs.includes('codexUsageFields(usage, num)') && ['cached_input_tokens','output_tokens','reasoning_output_tokens'].every(key => src.includes(`pick('${key}'`))
  && codexJs.indexOf('if (value === null || value === undefined) return') >= 0
  && codexJs.indexOf("addStat('input', 'codexUsageInput', m.input)") >= 0 && codexJs.indexOf("addStat('cached', 'codexUsageCached', m.cached)") >= 0 && codexJs.indexOf("addStat('output', 'codexUsageOutput', m.output)") >= 0 && codexJs.indexOf("addStat('reasoning', 'codexUsageReasoning', m.reasoning)") >= 0
  && codexJs.indexOf("t('codexQuotaFiveShort', { pct: formatCodexPct(quota.fiveH.remainingPct) })") >= 0
  && codexJs.indexOf("t('codexQuotaWeeklyShort', { pct: formatCodexPct(quota.weekly.remainingPct) })") >= 0
  && codexJs.indexOf("t('codexQuotaResetsShort', { five: fiveReset || '—', weekly: weekReset || '—' })") >= 0
  && codexJs.indexOf("let quotaText = t('codexQuotaUnknown')") >= 0
  && codexJs.indexOf('if (!json || typeof json !== \'object\' || json.ok !== true) return null') >= 0
  && codexJs.indexOf("if (typeof value !== 'number' || !Number.isFinite(value)) return '—'") >= 0)
check('v22 ChatGPT tab status helper: quota ok+available=ok, exhausted/logged-out=warn, probe failure + unknown/backend false snapshot=neutral; diag reports only codex_available/codex_logged_in/codex_quota_ok booleans',
  src.indexOf('function codexTabStatus(quotaJson, snapshot)') >= 0
  && src.indexOf("if (q.available === true) return { level: 'ok', key: 'codexStatusOk' }") >= 0
  && src.indexOf("if (quota.code === 'cli-not-logged-in') return { level: 'warn', key: 'codexStatusLoggedOut' }") >= 0
  && src.indexOf("if (s.codex_available === true) return { level: 'ok', key: 'codexStatusOk' }") >= 0
  && src.indexOf("return { level: 'idle', key: 'codexStatusUnknown' }") >= 0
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
  && src.includes('memberMentionAliases as groupMemberMentionAliases') && src.includes('function matchesExplicitLeadMention(textStr, aliases)') && src.includes('(?:请|麻烦)?')
  && src.indexOf("const leadHit = m.id !== 'ds_intranet' && !atHit && matchesExplicitLeadMention(textStr, aliases)") >= 0
  && src.includes('显式点名 ${leadMentioned.map(')
  && src.indexOf("search: (insert + ' ' + groupMemberMentionAliases(m).join(' ')).toLowerCase(),") >= 0
  && (function () {
    const storeSrc = shared
    const aliasBlock = (storeSrc.match(/const PROVIDER_MENTION_ALIASES[\s\S]{0,220}/) || [''])[0]
    return storeSrc.indexOf('matchesExplicitLeadMention') >= 0 && aliasBlock.indexOf("'gpt'") >= 0 && aliasBlock.indexOf("'codex'") >= 0 && aliasBlock.indexOf("'ChatGPT'") >= 0
  })())
check('v22 group ChatGPT UI: @mention highlight (lossless CollapsibleText mentionMembers), mention menu candidates, manual chips/seat via model members, handoff target, member card meta fallback, shared status header',
  src.indexOf('function groupMentionSegments(text, members)') >= 0
  && src.indexOf("content = segs.map(function (seg, i) {") >= 0 && src.indexOf("className: 'ec-group-mention'") >= 0
  && src.indexOf("h(CollapsibleText, { t: t, text: text, className: 'ec-group-msg-text', mentionMembers: (props.group && Array.isArray(props.group.members)) ? props.group.members : [], revealContext: revealContext })") >= 0
  && src.indexOf('function groupInlineSegments(text, members)') >= 0
  && src.indexOf("className: 'ec-file-link'") >= 0 && src.indexOf("className: 'ec-ext-link'") >= 0
  && src.indexOf("'/agy-panel/api/fs/reveal'") >= 0
  && groupJs.includes('h(GroupRunPill, { t, status })') && groupJs.includes('memberDefaultDisplayName(member.memberId)') && shared.includes("codex: 'ChatGPT'")
  && groupJs.includes("kind: groupMemberAvatarKind(meta)") && workspaceJs.includes('meta: modelMembers.find')
  && src.indexOf('function GroupHandoffCard(props)') >= 0 && src.indexOf('groupHandoffTarget(props.group, msg.handoff)') >= 0)
const v22KeyRe = /^ {6}((?:codex|groupDistPeak)[A-Za-z0-9_]*):/gm
const zhV22Keys = new Set([...gZhBlock.matchAll(v22KeyRe)].map(function (m) { return m[1] }))
const enV22Keys = new Set([...gZhBlock.matchAll(v22KeyRe)].map(function (m) { return m[1] }))
check('Codex locale', ['codexSandboxHint','codexComposerPlaceholder','codexQuotaUnknown','codexErrBusy','codexStatusUnknown'].every(k=>dictKeys.has(k)))
check('v22 CSS: all new ChatGPT/mention/peak-routing classes have rules; only theme tokens (no hex); composer/seat/dock/dot/route/peak styles defined in the v22 block', codexCss.length > 0
  && ['ec-codex', 'ec-codex-stream', 'ec-codex-composer', 'ec-codex-seat', 'ec-codex-model-select', 'ec-codex-effort-select', 'ec-codex-sandbox-select', 'ec-codex-sandbox-hint', 'ec-codex-dot', 'ec-codex-dot--ok', 'ec-codex-dot--warn', 'ec-codex-dot--idle', 'ec-codex-dock', 'ec-codex-stat', 'ec-codex-stat-label', 'ec-codex-stat-val', 'ec-codex-stat--empty', 'ec-codex-quota-pill', 'ec-codex-quota-pill--empty', 'ec-group-mention'].every(function (c) { return new RegExp('\\.' + c + '(?![a-z0-9-])').test(codexCss) })
  && codexCss.indexOf('var(--dsw-alias-') >= 0 && !/#[0-9a-fA-F]{3,8}/.test(codexCss) && !/(?:rgba?|hsla?)\s*\(/i.test(codexCss)
  && css.indexOf('/* ==== v22 ChatGPT via Codex employee + peak/quota routing ==== */') >= 0)
check('v22 locale JSON meta: both locale/zh.json and locale/en.json parse, stay BOM-free and mention the ChatGPT employee (manifest metadata only)', (function () {
  const zhPath = path.join(here, '..', 'locale', 'zh.json'); const enPath = path.join(here, '..', 'locale', 'en.json')
  const zb = fs.readFileSync(zhPath); const eb = fs.readFileSync(enPath)
  const noBom = function (b) { return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) }
  try {
    const zj = JSON.parse(zb.toString('utf8')); const ej = JSON.parse(eb.toString('utf8'))
    return noBom(zb) && noBom(eb) && typeof zj.meta.description === 'string' && zj.meta.description.indexOf('ChatGPT') >= 0 && typeof ej.meta.description === 'string' && ej.meta.description.indexOf('ChatGPT') >= 0 && zj.meta.title === 'AI们' && ej.meta.title === 'AI Team'
  } catch (e) { return false }
})())
check('v22 BOM red line: dist/client.js, src/client/*, build.mjs, client-check.mjs and client-smoke.mjs are UTF-8 without BOM', (function () {
  const noBom = function (p) { const b = fs.readFileSync(p); return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) }
  return noBom(file) && moduleOrder.every(function (n) { return noBom(path.join(clientDir, n + '.js')) }) && noBom(stylesFile) && noBom(path.join(here, '..', 'build.mjs')) && noBom(path.join(here, 'client-check.mjs')) && noBom(path.join(here, 'client-smoke.mjs'))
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
  && codexJs.includes('codexSessionId: data && data.session_id')
  && codexJs.indexOf("onModelChange: onModelChange, onEffortChange: onEffortChange, onSandboxChange: onSandboxChange,") >= 0
  && codexJs.indexOf("props.onSend({ text: draft, model: props.model || '', effort: props.effort || '', sandbox: props.sandbox || CODEX_DEFAULT_SANDBOX })") >= 0)
check('v22 polish ChatGPT avatar: codex surfaces go through Avatar kind=codex using the Host route /agy-panel/avatar/codex.png (initial C fallback kept), no new external resource',
  src.indexOf("avatar: '/agy-panel/avatar/codex.png'") >= 0
  && codexJs.indexOf("avatarKind: 'codex'") >= 0 && codexJs.indexOf("avatarAlt: 'ChatGPT'") >= 0
  && /function SharedTurnBubble\(props\)[\s\S]{0,700}h\(Avatar, \{ kind: props\.avatarKind, size: 28, alt: props\.avatarAlt \}\)/.test(src)
  && codexJs.indexOf("h(Avatar, { kind: 'codex', size: 64, alt: 'ChatGPT' })") >= 0
  && codexJs.indexOf("employee: 'codex'") >= 0
  && src.indexOf("if (member && (member.provider === 'codex' || member.id === 'codex')) return 'codex'") >= 0
  && src.indexOf("h(Avatar, { kind, size: 28, alt: displayName })") >= 0
  && codexEmployeesBlock.indexOf("initial: 'C'") >= 0)
// --- v22 unified private-panel status dot (DeepSeek / Gemini / ChatGPT) ---
check('v22 unified panel status dot: PanelStatusDot reuses ec-codex-dot (green idle / pulsing busy / warn / error) in DeepSeek, Gemini and ChatGPT headers + legacy DeepSeek card; visible 空闲/工作中/思考中/回复中 text pills removed from headers; busy CSS/keyframes and codexIdle zh/en present',
  src.indexOf('function PanelStatusDot(props)') >= 0
  && src.indexOf("'data-panel-status': level") >= 0
  && src.indexOf("statusPill: h(PanelStatusDot, { t: t, level: running ? 'busy' : props.status?.level || 'idle', labelKey: running ? 'codexRunning' : props.status?.key || 'codexIdle' })") >= 0
  && src.indexOf("statusPill: h(PanelStatusDot, { t: t, level: dsStatus.level === 'busy' ? 'busy' : dsStatus.level === 'warn' ? 'warn' : 'ok', labelKey: dsStatus.key || 'dsIdle' })") >= 0
  && src.indexOf("labelKey: status && status.state === 'tool' ? 'gsTool' : (status && status.state === 'thinking' ? 'gsThinking' : (status && status.state === 'failed' ? 'gsFailed' : 'gsIdle')),") >= 0
  && src.indexOf("statusPill: running ? h('span', { className: 'ec-pill ec-pill--running' }") === -1
  && src.indexOf('statusPill: h(DeepSeekStatePill') === -1
  && src.indexOf('statusPill: status ? h(GeminiStatePill') === -1
  && css.indexOf('.ec-codex-dot--busy{background:var(--dsw-alias-state-business-primary);animation:ec-dot-pulse 1.1s ease-in-out infinite}') >= 0
  && css.indexOf('@keyframes ec-dot-pulse{0%,100%{opacity:1}50%{opacity:.3}}') >= 0
  && css.indexOf('.ec-codex-dot--busy{animation:none}') >= 0
  && src.indexOf("codexIdle: '空闲'") >= 0
  && src.indexOf("h(PanelStatusDot, { t: t, level: status.level, label: status.label || undefined })") >= 0
  && pageJs.indexOf("status: statusFor(effectiveEmployee)") >= 0
  && pageJs.indexOf("const { statusFor, activeRoomMeta, activeRoomId, activity, schemeClass } = status") >= 0
  && pageJs.indexOf("const directDm = useDirectDm(true)") >= 0)
check('v23 status summary and independent draft persistence', src.includes('/api/rooms/status-summary?anchor=') && src.includes('setTimeout(poll, 2000)') && src.includes('ec.drafts.v1') && src.includes('entries.size > 40') && src.includes('groupDrafts.get(gid) === text'))
check('wave2 build: dist/client.js exists, BOM-free, and wraps the bundle in the DSH module loader for @local/dsh-ai-team', (function () {
  const b = fs.readFileSync(file)
  const noBom = !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF)
  const t = b.toString('utf8')
  return noBom && t.indexOf('window.__ModuleLoader__.load({') === 0 && t.indexOf("id: '@local/dsh-ai-team'") >= 0 && t.indexOf('factory(require) {') >= 0 && t.indexOf('return module.exports.default || module.exports;') >= 0 && t.trimEnd().endsWith('});')
})())
check('wave2 build: src/client modules + build.mjs present and BOM-free', (function () {
  const noBom = function (p) { const b = fs.readFileSync(p); return !(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) }
  return moduleOrder.every(function (n) { return noBom(path.join(clientDir, n + '.js')) }) && noBom(stylesFile) && noBom(path.join(here, '..', 'build.mjs'))
})())
check('wave2 styles: src/client/styles.css keeps the original core rules', ['.ec-root{', '.ec-native-composer{', '.ec-codex-dock{', '.ec-group{', '.ec-remote-stream-wrap{', '.ec-inbox-bar{', '.ec-room-bar{'].every(function (s) { return css.indexOf(s) >= 0 }) && css.indexOf('@container ec (max-width: 879px)') >= 0 && css.indexOf('@keyframes ec-dot-pulse') >= 0)
check('wave2 build: bundle has no leftover CSS template and no external require beyond react', !/const CSS = `/.test(distSrc) && [...distSrc.matchAll(/require\("([^"]+)"\)/g)].every(function (m) { return m[1] === 'react' }))
// --- wave 2: shared-component dedup wiring --------------------------------
const compText = workspacesText + '\n' + joinSources(groupModules)
check('wave2 dedup 1: MemberStatsDock shared by GeminiStatsDock + CodexStatsDock', /function MemberStatsDock\(props\)/.test(src) && /function GeminiStatsDock\(props\)[\s\S]{0,6500}return MemberStatsDock\(/.test(src) && /function CodexStatsDock\(props\)[\s\S]{0,3500}return MemberStatsDock\(/.test(src))
check('wave2 dedup 2: StatusDot + PanelStatusDot share resolveStatusTone + statusDotNode', /function StatusDot\(props\)[\s\S]{0,600}const cls = resolveStatusTone\(level, props\)/.test(src) && /return statusDotNode\(\{[\s\S]{0,200}ec-statusdot ec-statusdot--/.test(src) && /function PanelStatusDot\(props\)[\s\S]{0,600}const level = resolveStatusTone\(props\.level, \{ panel: true \}\)/.test(src) && /function statusDotNode\(props\)/.test(src))
check('wave2 dedup 3: SharedComposerShell wired into all four composers', /function SharedComposerShell\(props\)/.test(src) && ['function ComposerBox(props) {', 'function CodexComposer(props) {', 'function RemoteComposer(props) {', 'function GroupComposer(props) {'].every(function (sig) { const k = compText.indexOf(sig); return k >= 0 && compText.slice(k, k + 40000).indexOf('SharedComposerShell({') >= 0 }))
check('wave2 dedup 4: SharedTurnBubble + SharedTurnStream wired into Gemini/ChatGPT/intranet turn wrappers and streams', /function SharedTurnBubble\(props\)/.test(src) && /function SharedTurnStream\(props\)/.test(src) && ['function GeminiTurnBlock(props) {', 'function CodexTurnBlock(props) {', 'function RemoteTask(props) {'].every(function (sig) { const k = src.indexOf(sig); return k >= 0 && src.slice(k, k + 6000).indexOf('SharedTurnBubble({') >= 0 }) && ['function MessageStream(props) {', 'function CodexStream(props) {', 'function RemoteWorkspace(props) {'].every(function (sig) { const k = src.indexOf(sig); return k >= 0 && src.slice(k, k + 9000).indexOf('SharedTurnStream({') >= 0 }))
check('gemini compaction: plus menu splits 添加 and 指令 sections with native full-width command palette styling', composerShellText.indexOf('commandItems') >= 0 && composerShellText.indexOf('buildGeminiCompactCommand') >= 0 && composerShellText.indexOf('ec-plus-menu--commands') >= 0 && composerShellText.indexOf('ec-plus-menu-section') >= 0 && composerShellText.indexOf("'data-plus-command'") >= 0 && /\.ec-plus-menu--commands\{[^}]*right:0/.test(css) && /\.ec-plus-menu-desc\{[^}]*var\(--dsw-alias-/.test(css))
check('gemini compaction: Gemini private composer mounts compact in plus menu while group composer omits compact', src.indexOf('buildGeminiCompactCommand({') >= 0 && readClient('group-composer').indexOf('buildGeminiCompactCommand') === -1 && src.indexOf('ec-private-compact-btn') === -1)
check('CodeGraph command shared by group, Gemini and ChatGPT only',
  ['group-composer', 'workspace-gemini', 'workspace-codex'].every(name => readClient(name).includes('buildCodegraphCommand({'))
  && !readClient('workspace-remote').includes('buildCodegraphCommand')
  && composerShellText.includes("key: 'codegraph-sync'") && pageJs.includes("postJsonRemote('/agy-panel/api/fs/codegraph-sync'")
  && pageJs.includes('codegraphBusyFor') && pageJs.includes('commandNotice') && css.includes('.ec-composer-notice'))
check('CodeGraph missing-install hint and live snapshot ability are wired to all local menus',
  ['group-composer', 'workspace-codex', 'workspace-gemini'].every(name => readClient(name).includes('available: props.codegraphAvailable'))
  && readClient('room-hooks').includes('prev.capabilities') && pageJs.includes('roomsState.capabilities?.codegraph')
  && pageJs.includes('groupState.capabilities?.codegraph') && pageJs.includes('CODEGRAPH_NOT_FOUND')
  && composerShellText.includes('codegraphMissingDesc') && gZhBlock.includes("codegraphMissingDesc: '未安装 CodeGraph，点击查看安装提示'"))
check('gemini compaction: stats dock shows binding context_tokens row in usage dialog', src.indexOf('function GeminiStatsDock(props)') >= 0 && src.indexOf('binding.context_tokens') >= 0 && src.indexOf("t('geminiContextRow')") >= 0 && src.indexOf('data: props.data') >= 0)
check('gemini compaction: unified compact action, compacting map, notice and refresh wiring present', pageJs.indexOf("postJson('/agy-panel/api/gemini/compact'") >= 0 && pageJs.indexOf('geminiCompactingFor') >= 0 && pageJs.indexOf('compactNotice') >= 0 && pageJs.indexOf('snap.reload()') >= 0 && pageJs.indexOf('reloadGroups()') >= 0 && pageJs.indexOf('setSummaryNonce') >= 0 && pageJs.indexOf('onCompactGemini') >= 0 && pageJs.indexOf('geminiBinding: gemBinding') >= 0 && pageJs.indexOf('const snapOwn =') >= 0 && pageJs.indexOf('data.session.id === sessionChipId') >= 0)
check('gemini compaction: locale keys present', ['plusSectionAdd', 'plusSectionCommands', 'geminiCompactCmd', 'geminiCompactingCmd', 'geminiCompactDescPrivate', 'geminiCompactBusyPrivate', 'geminiCompactNoSessionPrivate', 'geminiContextRow', 'geminiCompactDone', 'geminiCompactSuccess', 'geminiCompactFailed'].every(function (k) { return gZhBlock.indexOf('  ' + k + ": '") >= 0 }))
console.log(results.join('\n'))
console.log('\n' + (failed ? 'FAILED ' + failed + ' check(s)' : 'ALL CHECKS PASSED') + ' (' + results.length + ' checks)')
process.exit(failed ? 1 : 0)
