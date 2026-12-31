
import { runMemoryCli } from './memory-cli.mjs'
import { spawn, execFile } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { StringDecoder } from 'node:string_decoder'

export const SERVER_VERSION = '0.2.0'
export const SANDBOX_MODES = ['read-only', 'workspace-write', 'danger-full-access']
export const APPROVAL_POLICIES = ['never', 'on-request', 'on-failure', 'untrusted']
export const REASONING_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent']
export const TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled'])
export const MAX_HOP_DEPTH = Number(process.env.CODEX_AGY_MAX_HOP_DEPTH || 3)

const DEFAULT_PROXY = process.env.CODEX_PROXY || process.env.HTTPS_PROXY || process.env.HTTP_PROXY || ''
const MAX_ANSWER_CHARS = Number(process.env.CODEX_MCP_MAX_ANSWER || 120000)

export function getCurrentHopDepth(env = process.env) {
  const raw = Number(env.CODEX_AGY_HOP_DEPTH || 0)
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0
}

export function getBridgeDir() {
  return process.env.CODEX_BRIDGE_DIR || path.join(os.homedir(), '.dsh', 'codex-bridge')
}

export function getRunsDir() {
  const dir = process.env.CODEX_RUNS_DIR || path.join(getBridgeDir(), 'runs')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function resolveCodexEntry() {
  if (process.env.CODEX_JS_PATH && fs.existsSync(process.env.CODEX_JS_PATH)) {
    return { command: process.execPath, prefixArgs: [process.env.CODEX_JS_PATH], display: process.env.CODEX_JS_PATH, isNativeExe: false, packageRoot: null }
  }
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
  const pkgRoot = path.join(appData, 'npm', 'node_modules', '@openai', 'codex')
  if (process.platform === 'win32') {
    const targetTriple = process.arch === 'arm64' ? 'aarch64-pc-windows-msvc' : 'x86_64-pc-windows-msvc'
    const platformPkg = process.arch === 'arm64' ? '@openai/codex-win32-arm64' : '@openai/codex-win32-x64'
    const nativeCandidates = [
      path.join(pkgRoot, 'node_modules', ...platformPkg.split('/'), 'vendor', targetTriple, 'bin', 'codex.exe'),
      path.join(pkgRoot, 'vendor', targetTriple, 'bin', 'codex.exe'),
    ]
    for (const exe of nativeCandidates) {
      if (fs.existsSync(exe)) {
        return { command: exe, prefixArgs: [], display: exe, isNativeExe: true, packageRoot: pkgRoot }
      }
    }
  }
  const candidate = path.join(pkgRoot, 'bin', 'codex.js')
  if (fs.existsSync(candidate)) {
    return { command: process.execPath, prefixArgs: [candidate], display: candidate, isNativeExe: false, packageRoot: pkgRoot }
  }
  const fallbackBin = process.env.CODEX_BIN || (process.platform === 'win32' ? 'codex.cmd' : 'codex')
  return { command: fallbackBin, prefixArgs: [], display: fallbackBin, isNativeExe: false, packageRoot: null }
}

export function buildChildEnv(extra = {}, entry = null) {
  const env = { ...process.env, TEAM_MEMORY_MEMBER: 'codex', ...extra }
  if (!env.HTTP_PROXY && DEFAULT_PROXY) env.HTTP_PROXY = DEFAULT_PROXY
  if (!env.HTTPS_PROXY && DEFAULT_PROXY) env.HTTPS_PROXY = DEFAULT_PROXY
  env.NO_COLOR = '1'
  const resolved = entry || resolveCodexEntry()
  if (resolved && resolved.isNativeExe && resolved.packageRoot) {
    env.CODEX_MANAGED_PACKAGE_ROOT = resolved.packageRoot
    env.CODEX_MANAGED_BY_NPM = '1'
  }
  return env
}

function nowIso() {
  return new Date().toISOString()
}

function atomicWriteText(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}-${crypto.randomBytes(3).toString('hex')}`
  fs.writeFileSync(tmpPath, content, 'utf8')
  let lastErr = null
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.renameSync(tmpPath, targetPath)
      return
    } catch (e) {
      lastErr = e
      if (e && (e.code === 'EPERM' || e.code === 'EACCES' || e.code === 'EBUSY')) {
        const until = Date.now() + 20 * (attempt + 1)
        while (Date.now() < until) { /* spin */ }
        continue
      }
      break
    }
  }
  try { fs.unlinkSync(tmpPath) } catch { /* ignore */ }
  throw lastErr
}

function execCodexQuick(args, timeoutMs = 10000) {
  const entry = resolveCodexEntry()
  return new Promise((resolve) => {
    execFile(
      entry.command,
      [...entry.prefixArgs, ...args],
      { env: buildChildEnv(), timeout: timeoutMs, windowsHide: true, maxBuffer: 2 * 1024 * 1024 },
      (err, stdout, stderr) => {
        resolve({
          ok: !err,
          code: err && typeof err.code === 'number' ? err.code : (err ? 1 : 0),
          stdout: String(stdout || '').trim(),
          stderr: String(stderr || '').trim(),
          error: err ? String(err.message || err) : null,
        })
      },
    )
  })
}

export async function getCodexStatus() {
  const entry = resolveCodexEntry()
  const [ver, login] = await Promise.all([
    execCodexQuick(['--version'], 8000),
    execCodexQuick(['login', 'status'], 8000),
  ])
  const loginText = [login.stdout, login.stderr].filter(Boolean).join('\n').trim()
  const loggedIn = login.ok && !/not logged in/i.test(loginText)
  const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')
  return {
    version: ver.stdout || null,
    entry: entry.display,
    logged_in: loggedIn,
    login_status: loginText || (login.ok ? 'Logged in' : 'Unknown'),
    codex_home_exists: fs.existsSync(codexHome),
    proxy: {
      http: process.env.HTTP_PROXY || DEFAULT_PROXY || null,
      https: process.env.HTTPS_PROXY || DEFAULT_PROXY || null,
    },
    hint: loggedIn ? null : 'Codex CLI 尚未登录。请在终端运行 `codex login` 完成 ChatGPT 订阅授权后重试。',
  }
}

export function distillCodex({ system, input, signal, timeoutMs }, launch = spawn) {
  const entry = resolveCodexEntry()
  const args = [...entry.prefixArgs, 'exec', '--ephemeral', '--sandbox', 'read-only', '--skip-git-repo-check',
    '--no-subagents', '--ignore-user-config', '--json', '-c', 'model_reasoning_effort="low"', '-']
  const state = { messages: [] }
  return runMemoryCli({ signal, timeoutMs, stdin: system + '\n\n' + input,
    start: () => launch(entry.command, args, { cwd: os.tmpdir(), shell: false, windowsHide: true,
      env: buildChildEnv({ TEAM_MEMORY_MEMBER: 'disabled' }, entry), stdio: ['pipe','pipe','pipe'] }),
    receive: raw => applyCodexEvent(state, raw), result: () => state.messages.at(-1),
  })
}

/** Parse a JSONL event from current or historical Codex CLI versions. */
export function applyCodexEvent(state, evt) {
  if (!evt || typeof evt !== 'object') return
  const type = String(evt.type || '')

  if (type === 'thread.started' && typeof evt.thread_id === 'string') {
    state.thread_id = evt.thread_id
  } else if (typeof evt.thread_id === 'string' && !state.thread_id) {
    state.thread_id = evt.thread_id
  } else if (typeof evt.session_id === 'string' && !state.thread_id) {
    state.thread_id = evt.session_id
  }

  if (type === 'turn.completed' && evt.usage && typeof evt.usage === 'object') {
    state.usage = evt.usage
  } else if (evt.usage && typeof evt.usage === 'object') {
    state.usage = evt.usage
  }

  if (type === 'error' || type === 'turn.failed') {
    const msg = evt.message || (evt.error && evt.error.message) || JSON.stringify(evt)
    if (msg) state.last_event_error = String(msg)
  }

  if (type === 'item.completed' && evt.item && typeof evt.item === 'object') {
    const item = evt.item
    if (item.type === 'agent_message' || item.type === 'message' || item.role === 'assistant') {
      if (typeof item.text === 'string' && item.text.trim()) {
        state.messages.push(item.text)
      } else if (Array.isArray(item.content)) {
        const text = item.content
          .map((c) => (typeof c === 'string' ? c : (c && typeof c.text === 'string' ? c.text : '')))
          .filter(Boolean)
          .join('\n')
        if (text.trim()) state.messages.push(text)
      }
    }
  } else if (type === 'agent_message' && typeof evt.text === 'string' && evt.text.trim()) {
    state.messages.push(evt.text)
  }
}

export function buildExecArgs(opts, lastMessageFile) {
  const args = ['exec']
  const isResume = Boolean(opts.session_id)
  const effort = typeof opts.effort === 'string' && opts.effort.trim() ? opts.effort.trim().toLowerCase() : null
  if (effort && !REASONING_EFFORTS.includes(effort)) {
    throw new Error(`invalid reasoning effort: ${effort} (expected ${REASONING_EFFORTS.join('|')})`)
  }
  const approvalPolicy = typeof opts.approval_policy === 'string' && opts.approval_policy.trim()
    ? opts.approval_policy.trim().toLowerCase()
    : 'never'
  if (!APPROVAL_POLICIES.includes(approvalPolicy)) {
    throw new Error(`invalid approval policy: ${approvalPolicy} (expected ${APPROVAL_POLICIES.join('|')})`)
  }
  const rawSandbox = typeof opts.sandbox === 'string' && opts.sandbox.trim() ? opts.sandbox.trim() : null
  const sandbox = rawSandbox || (isResume ? null : 'danger-full-access')
  if (sandbox && !SANDBOX_MODES.includes(sandbox)) {
    throw new Error(`invalid sandbox mode: ${sandbox} (expected ${SANDBOX_MODES.join('|')})`)
  }
  const bypassAll = sandbox === 'danger-full-access'
  if (isResume) {
    args.push('resume', '--json')
    if (lastMessageFile) args.push('-o', lastMessageFile)
    if (opts.skip_git_repo_check !== false) args.push('--skip-git-repo-check')
    if (opts.model) args.push('-m', opts.model)
    if (bypassAll) {
      args.push('--dangerously-bypass-approvals-and-sandbox')
    } else {
      args.push('-c', `approval_policy="${approvalPolicy}"`)
      if (sandbox) args.push('-c', `sandbox_mode="${sandbox}"`)
    }
    if (effort) args.push('-c', `model_reasoning_effort=${effort}`)
    if (opts.ephemeral) args.push('--ephemeral')
    for (const image of opts.images || []) args.push('-i', image)
    args.push(opts.session_id, '-')
    return args
  }
  args.push('--json', '--color', 'never')
  if (lastMessageFile) args.push('-o', lastMessageFile)
  if (opts.skip_git_repo_check !== false) args.push('--skip-git-repo-check')
  if (opts.cwd) args.push('-C', opts.cwd)
  if (opts.model) args.push('-m', opts.model)
  if (bypassAll) {
    args.push('--dangerously-bypass-approvals-and-sandbox')
  } else {
    args.push('-c', `approval_policy="${approvalPolicy}"`)
    args.push('-s', sandbox)
  }
  if (effort) args.push('-c', `model_reasoning_effort=${effort}`)
  if (opts.ephemeral) args.push('--ephemeral')
  for (const image of opts.images || []) args.push('-i', image)
  args.push('-') // read prompt from stdin to avoid Windows command-line length/escaping issues
  return args
}

let cachedModels = null
let cachedModelsAt = 0
const MODELS_CACHE_TTL_MS = 5 * 60_000

/**
 * List visible Codex models from `codex debug models` (cached 5 min).
 */
export async function listCodexModels({ forceRefresh = false, timeoutMs = 10_000 } = {}) {
  const now = Date.now()
  if (!forceRefresh && cachedModels && (now - cachedModelsAt) < MODELS_CACHE_TTL_MS) {
    return { ok: true, models: cachedModels, cached: true }
  }
  const entry = resolveCodexEntry()
  const res = await new Promise((resolve) => {
    execFile(
      entry.command,
      [...entry.prefixArgs, 'debug', 'models'],
      { env: buildChildEnv(), timeout: timeoutMs, windowsHide: true, maxBuffer: 20 * 1024 * 1024 },
      (err, stdout) => {
        resolve({ ok: !err, stdout: String(stdout || '') })
      },
    )
  })
  if (!res.ok || !res.stdout.trim()) {
    return { ok: false, models: cachedModels || [], cached: Boolean(cachedModels) }
  }
  try {
    const parsed = JSON.parse(res.stdout)
    const models = (Array.isArray(parsed?.models) ? parsed.models : [])
      .filter((m) => m && typeof m.slug === 'string' && m.visibility === 'list')
      .map((m) => ({
        slug: m.slug,
        display_name: m.display_name || m.slug,
        default_reasoning_level: m.default_reasoning_level || 'low',
        supported_reasoning_levels: Array.isArray(m.supported_reasoning_levels)
          ? m.supported_reasoning_levels.map((r) => r && r.effort).filter(Boolean)
          : [],
      }))
    cachedModels = models
    cachedModelsAt = now
    return { ok: true, models, cached: false }
  } catch {
    return { ok: false, models: cachedModels || [], cached: Boolean(cachedModels) }
  }
}

const jobs = new Map()
let loaded = false

function ensureLoaded() {
  if (loaded) return
  loaded = true
  const runsDir = getRunsDir()
  let entries = []
  try { entries = fs.readdirSync(runsDir, { withFileTypes: true }) } catch { return }
  for (const e of entries) {
    if (!e.isDirectory()) continue
    const metaPath = path.join(runsDir, e.name, 'meta.json')
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
      if (meta && meta.job_id) {
        if (!TERMINAL_STATUSES.has(meta.status)) {
          meta.status = 'failed'
          meta.error = meta.error || 'process lost across server restart'
          meta.finished_at = meta.finished_at || nowIso()
          try { atomicWriteText(metaPath, JSON.stringify(meta, null, 2)) } catch { /* ignore */ }
        }
        jobs.set(meta.job_id, meta)
      }
    } catch { /* ignore broken dirs */ }
  }
}

function persistMeta(job) {
  if (TERMINAL_STATUSES.has(job.status) && !job.finished_at) job.finished_at = nowIso()
  const meta = {
    job_id: job.job_id,
    session_id: job.session_id ?? null,
    status: job.status,
    cwd: job.cwd ?? null,
    model: job.model ?? null,
    sandbox: job.sandbox ?? null,
    created_at: job.created_at,
    updated_at: nowIso(),
    finished_at: job.finished_at ?? null,
    exit_code: job.exit_code ?? null,
    usage: job.usage ?? null,
    error: job.error ?? null,
    final_text: job.final_text ?? null,
    events_count: job.events_count ?? 0,
  }
  atomicWriteText(path.join(job.dir, 'meta.json'), JSON.stringify(meta, null, 2))
}

function summarizeJob(job, includeOutput = false) {
  const out = {
    job_id: job.job_id,
    session_id: job.session_id ?? null,
    status: job.status,
    cwd: job.cwd ?? null,
    model: job.model ?? null,
    sandbox: job.sandbox ?? null,
    created_at: job.created_at,
    finished_at: job.finished_at ?? null,
    exit_code: job.exit_code ?? null,
    usage: job.usage ?? null,
    error: job.error ?? null,
  }
  if (includeOutput) {
    let text = job.final_text || ''
    if (text.length > MAX_ANSWER_CHARS) {
      text = text.slice(0, MAX_ANSWER_CHARS) + `\n...[truncated at ${MAX_ANSWER_CHARS} chars]`
    }
    out.final_text = text
  }
  return out
}

export async function startCodexJob(opts = {}) {
  ensureLoaded()
  const hopDepth = getCurrentHopDepth()
  if (hopDepth >= MAX_HOP_DEPTH) {
    throw new Error(`hop depth limit reached (${hopDepth} >= ${MAX_HOP_DEPTH}); refusing recursive codex delegation`)
  }
  const prompt = typeof opts.prompt === 'string' ? opts.prompt.trim() : ''
  if (!prompt) throw new Error('prompt is required')
  const cwd = opts.cwd ? path.resolve(opts.cwd) : process.cwd()
  if (!fs.existsSync(cwd)) throw new Error(`cwd does not exist: ${cwd}`)
  const sandbox = opts.sandbox || 'danger-full-access'
  if (!SANDBOX_MODES.includes(sandbox)) {
    throw new Error(`invalid sandbox mode: ${sandbox}`)
  }

  const jobId = `codex-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`
  const dir = path.join(getRunsDir(), jobId)
  fs.mkdirSync(dir, { recursive: true })
  const lastMsgPath = path.join(dir, 'last-message.txt')
  const eventsPath = path.join(dir, 'events.jsonl')
  const stderrPath = path.join(dir, 'stderr.log')

  const entry = resolveCodexEntry()
  const execArgs = buildExecArgs({
    images: opts.images,
    session_id: opts.session_id || null,
    cwd,
    model: opts.model || null,
    effort: opts.effort || null,
    sandbox,
    ephemeral: Boolean(opts.ephemeral),
    skip_git_repo_check: opts.skip_git_repo_check !== false,
  }, lastMsgPath)

  const job = {
    job_id: jobId,
    dir,
    session_id: opts.session_id || null,
    status: 'running',
    cwd,
    model: opts.model || null,
    effort: opts.effort || null,
    sandbox,
    created_at: nowIso(),
    finished_at: null,
    exit_code: null,
    usage: null,
    error: null,
    final_text: null,
    events_count: 0,
    child: null,
    waiters: [],
    timeoutHandle: null,
  }
  jobs.set(jobId, job)
  persistMeta(job)

  const eventsStream = fs.createWriteStream(eventsPath, { flags: 'a' })
  const stderrStream = fs.createWriteStream(stderrPath, { flags: 'a' })
  const parseState = { thread_id: job.session_id, usage: null, messages: [], last_event_error: null }
  const stderrChunks = []

  const child = spawn(entry.command, [...entry.prefixArgs, ...execArgs], {
    cwd,
    env: buildChildEnv({ CODEX_AGY_HOP_DEPTH: String(hopDepth + 1) }),
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })
  job.child = child

  const timeoutSec = Number(opts.timeout_seconds || 300)
  if (timeoutSec > 0) {
    job.timeoutHandle = setTimeout(() => {
      if (!TERMINAL_STATUSES.has(job.status)) {
        job.error = `timed out after ${timeoutSec}s`
        try { child.kill('SIGTERM') } catch { /* ignore */ }
        setTimeout(() => {
          try { if (!child.killed) child.kill('SIGKILL') } catch { /* ignore */ }
        }, 2000).unref()
      }
    }, timeoutSec * 1000)
    job.timeoutHandle.unref()
  }

  const decoder = new StringDecoder('utf8')
  let buf = ''
  child.stdout.on('data', (chunk) => {
    buf += decoder.write(chunk)
    let nl
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (!line) continue
      eventsStream.write(line + '\n')
      job.events_count += 1
      try {
        const evt = JSON.parse(line)
        applyCodexEvent(parseState, evt)
        opts.onEvent?.(evt)
        if (parseState.thread_id && !job.session_id) job.session_id = parseState.thread_id
        if (parseState.usage) job.usage = parseState.usage
      } catch { /* non-JSON stdout line ignored */ }
    }
  })

  child.stderr.on('data', (chunk) => {
    const s = chunk.toString('utf8')
    stderrStream.write(s)
    if (stderrChunks.length < 40) stderrChunks.push(s)
  })

  child.stdin.on('error', () => { /* ignore EPIPE if child exits early */ })
  child.stdin.end(prompt + '\n', 'utf8')

  const finalize = (code, spawnErr = null) => {
    if (job.timeoutHandle) { clearTimeout(job.timeoutHandle); job.timeoutHandle = null }
    const tail = (buf + decoder.end()).trim()
    if (tail) {
      eventsStream.write(tail + '\n')
      try { const event=JSON.parse(tail);applyCodexEvent(parseState,event);opts.onEvent?.(event) } catch { /* ignore */ }
    }
    eventsStream.end()
    stderrStream.end()

    if (parseState.thread_id) job.session_id = parseState.thread_id
    if (parseState.usage) job.usage = parseState.usage

    let finalText = ''
    try {
      if (fs.existsSync(lastMsgPath)) finalText = fs.readFileSync(lastMsgPath, 'utf8').trim()
    } catch { /* ignore */ }
    if (!finalText && parseState.messages.length > 0) {
      finalText = parseState.messages[parseState.messages.length - 1].trim()
    }
    job.final_text = finalText || null
    job.exit_code = typeof code === 'number' ? code : (spawnErr ? 1 : null)

    if (job.status !== 'cancelled') {
      if (spawnErr) {
        job.status = 'failed'
        job.error = String(spawnErr.message || spawnErr)
      } else if (code === 0 && !job.error) {
        job.status = 'completed'
      } else {
        job.status = 'failed'
        const stderrText = stderrChunks.join('').trim()
        job.error = job.error || parseState.last_event_error || stderrText.slice(-1500) || `codex exited with code ${code}`
      }
    }
    job.child = null
    persistMeta(job)
    for (const w of job.waiters.splice(0)) w()
  }

  child.on('error', (err) => finalize(1, err))
  child.on('close', (code) => finalize(code, null))

  const waitSec = opts.wait_seconds === undefined ? 0 : Number(opts.wait_seconds)
  if (waitSec > 0) {
    await waitCodexJob(jobId, waitSec)
  }
  return summarizeJob(job, TERMINAL_STATUSES.has(job.status))
}

export async function waitCodexJob(jobId, timeoutSeconds = 60) {
  ensureLoaded()
  const job = jobs.get(jobId)
  if (!job) throw new Error(`unknown job_id: ${jobId}`)
  if (!TERMINAL_STATUSES.has(job.status)) {
    const ms = Math.max(100, Math.min(600, Number(timeoutSeconds || 60)) * 1000)
    await new Promise((resolve) => {
      let done = false
      const finish = () => { if (!done) { done = true; clearTimeout(t); resolve() } }
      const t = setTimeout(finish, ms)
      t.unref()
      job.waiters.push(finish)
    })
  }
  return summarizeJob(job, TERMINAL_STATUSES.has(job.status))
}

export function getCodexJobResult(jobId) {
  ensureLoaded()
  const job = jobs.get(jobId)
  if (!job) throw new Error(`unknown job_id: ${jobId}`)
  return summarizeJob(job, true)
}

export function listCodexJobs(limit = 20) {
  ensureLoaded()
  const n = Math.max(1, Math.min(100, Number(limit || 20)))
  const list = [...jobs.values()]
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .slice(0, n)
    .map((j) => summarizeJob(j, false))
  return { count: list.length, jobs: list }
}

export async function cancelCodexJob(jobId) {
  ensureLoaded()
  const job = jobs.get(jobId)
  if (!job) throw new Error(`unknown job_id: ${jobId}`)
  if (!TERMINAL_STATUSES.has(job.status)) {
    job.status = 'cancelled'
    job.error = 'cancelled by caller'
    if (job.child) {
      try { job.child.kill('SIGTERM') } catch { /* ignore */ }
    }
    persistMeta(job)
    for (const w of job.waiters.splice(0)) w()
  }
  return summarizeJob(job, true)
}
