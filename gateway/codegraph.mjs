import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'

const failure = (status, code, message) => Object.assign(Error(message), { status, code })
const invalid = () => failure(400, 'SESSION_UNAVAILABLE', '工作区目录不可用。')
const local = p => typeof p === 'string' && path.isAbsolute(p) && !/^[\\/]{2}/.test(p)
  && (process.platform !== 'win32' || /^[a-z]:[\\/]/i.test(p))
const searchDirs = env => (env.PATH || env.Path || '').split(path.delimiter).filter(local)
const skip = new Set(['node_modules', 'dist', 'build', 'docs', 'assets', 'tmp'])
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false })

export const CODEGRAPH_INSTALL_CMD = 'npm install -g @colbymchenry/codegraph'
export const CODEGRAPH_INSTALL_HINT = '未检测到 CodeGraph CLI。请先在终端运行 ' + CODEGRAPH_INSTALL_CMD + ' 安装后再试（无需重启）。'

export function resolveCodegraphEntry({ env = process.env, existsSync = fs.existsSync, execPath = process.execPath } = {}) {
  const dirs = searchDirs(env)
  function bundled(root) {
    const file = path.join(root, 'node.exe')
    const script = path.join(root, 'lib/dist/bin/codegraph.js')
    if (existsSync(file) && existsSync(script)) {
      return { file, args: ['--liftoff-only', '--disable-warning=ExperimentalWarning', '--max-semi-space-size=16', script] }
    }
  }
  function npmEntry(dir) {
    const script = path.join(dir, 'node_modules/@colbymchenry/codegraph/dist/bin/codegraph.js')
    if (!existsSync(script)) return
    const nodeDirs = [...dirs]
    if (local(env.ProgramFiles)) nodeDirs.push(path.join(env.ProgramFiles, 'nodejs'))
    const node = process.platform === 'win32' ? 'node.exe' : 'node'
    const file = nodeDirs.map(base => path.join(base, node)).find(candidate => existsSync(candidate))
    if (file) return { file, args: [script] }
    if (local(execPath)) return { file: execPath, args: [script], env: { ELECTRON_RUN_AS_NODE: '1' } }
  }
  function executable(file) {
    if (!local(file) || !existsSync(file)) return
    if (/\.cmd$/i.test(file)) return bundled(path.resolve(path.dirname(file), '..')) || npmEntry(path.dirname(file))
    if (!/\.(bat|ps1)$/i.test(file)) return { file, args: [] }
  }
  const base = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
  const preferred = executable(env.DSH_CODEGRAPH_BIN) || (local(base) && bundled(path.join(base, 'codegraph/current')))
  if (preferred) return preferred
  const globalNpm = local(env.APPDATA) && npmEntry(path.join(env.APPDATA, 'npm'))
  if (globalNpm) return globalNpm
  for (const dir of dirs) {
    const cmd = path.join(dir, 'codegraph.cmd')
    const entry = executable(cmd) || executable(path.join(dir, 'codegraph.exe'))
    if (entry) return entry
    // A leftover Windows npm shim is not a runnable CLI without its package.
    if (process.platform === 'win32' && existsSync(cmd)) continue
    const binary = executable(path.join(dir, 'codegraph'))
    if (binary) return binary
  }
  return null
}

export function isCodegraphAvailable(opts) {
  return Boolean(resolveCodegraphEntry(opts))
}

export function codegraphRoot(cwd) {
  try {
    if (local(cwd) && stat(cwd)?.isDirectory()) {
      const real = fs.realpathSync.native(cwd)
      if (local(real) && path.relative(cwd, real) === '') return real
    }
  } catch {}
  throw invalid()
}

function inspect(dir) {
  const index = stat(path.join(dir, '.codegraph'))
  const git = stat(path.join(dir, '.git'))
  if ((index && !index.isDirectory()) || (git && !git.isDirectory() && !git.isFile())) throw invalid()
  return { dir, name: path.basename(dir), initialized: !!index, isGit: !!git }
}

export function discoverCodegraphTargets(cwd) {
  const root = inspect(codegraphRoot(cwd))
  if (root.initialized || root.isGit) return [root]
  const targets = []
  const children = fs.readdirSync(root.dir, { withFileTypes: true }).filter(d =>
    d.isDirectory() && !d.isSymbolicLink() && !d.name.startsWith('.') && !skip.has(d.name.toLowerCase()))
  for (const child of children.sort((a, b) => a.name.localeCompare(b.name))) {
    const target = inspect(path.join(root.dir, child.name))
    if (target.initialized || target.isGit) targets.push(target)
    if (targets.length === 20) break
  }
  return targets.length ? targets : [root]
}

// Drain both pipes even after reaching the capture limit. Never return diagnostics to the UI.
function runProcess(file, args, { cwd, timeout, env: overrides }) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, ...overrides, CODEGRAPH_TELEMETRY: '0', GIT_TERMINAL_PROMPT: '0' }
    // An inherited Git override must never redirect writes away from the selected workspace.
    for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[key]
    const proc = spawn(file, args, { cwd, shell: false, windowsHide: true, timeout, killSignal: 'SIGKILL',
      stdio: ['ignore', 'pipe', 'pipe'], env })
    let stdout = '', stderr = ''
    proc.stdout.setEncoding('utf8').on('data', s => { stdout = (stdout + s).slice(-32768) })
    proc.stderr.setEncoding('utf8').on('data', s => { stderr = (stderr + s).slice(-8192) })
    proc.on('error', reject)
    proc.on('close', (code, signal) => signal ? reject(Error('timeout')) : resolve({ code, stdout, stderr }))
  })
}

function remaining(end, cap) {
  const ms = Math.min(end - Date.now(), cap)
  if (ms <= 0) throw Error('timeout')
  return ms
}

function gitProcess(args, opts) {
  const name = process.platform === 'win32' ? 'git.exe' : 'git'
  const dirs = searchDirs(process.env)
  if (process.platform === 'win32' && local(process.env.ProgramFiles)) dirs.push(path.join(process.env.ProgramFiles, 'Git/cmd'))
  const git = dirs.map(dir => path.join(dir, name)).find(file => fs.existsSync(file))
  if (!git) throw Error('git unavailable')
  return runProcess(git, args, opts)
}

export async function ensureCodegraphGitIgnored(dir, { runGit = gitProcess, deadline = Infinity } = {}) {
  const git = async (...args) => {
    const result = await runGit(args, { cwd: dir, timeout: remaining(deadline, 10000) })
    if (result.code && !(args[0] === 'check-ignore' && result.code === 1)) throw Error('git failed')
    return args[0] === 'check-ignore' ? !result.code : result.stdout.trim()
  }
  let inside
  try { inside = await git('rev-parse', '--is-inside-work-tree') } catch (err) {
    if (err.message === 'timeout' || stat(path.join(dir, '.git'))) throw err
  }
  if (inside !== 'true') return { status: 'not_git' }
  if (await git('ls-files', '--', '.codegraph')) return { status: 'tracked' }
  const ignored = async () => await git('check-ignore', '-q', '.codegraph') && await git('check-ignore', '-q', '.codegraph/.gitignore')
  if (await ignored()) return { status: 'already_ignored' }

  const common = codegraphRoot(path.resolve(dir, await git('rev-parse', '--git-common-dir')))
  const info = path.join(common, 'info')
  const file = path.resolve(dir, await git('rev-parse', '--git-path', 'info/exclude'))
  const infoStat = stat(info)
  if (path.relative(path.join(info, 'exclude'), file) || (infoStat && !infoStat.isDirectory())) throw invalid()
  const existing = stat(file)
  if (existing && (!existing.isFile() || existing.nlink !== 1)) throw invalid()
  const before = existing ? fs.readFileSync(file, 'utf8') : ''
  if (!before.split('\n').some(line => /^\.codegraph\/?$/.test(line.trim()))) {
    if (!infoStat) fs.mkdirSync(info)
    fs.appendFileSync(file, (before && !before.endsWith('\n') ? '\n' : '') + '# CodeGraph local index\n.codegraph/\n')
  }
  if (!await ignored()) throw Error('git ignore overridden')
  return { status: 'excluded' }
}

function describe(action, output) {
  const count = output.match(/(?:Synced|Indexed)\s+(\d+)\s+(?:changed\s+)?files?/i)?.[1]
  if (/up to date/i.test(output)) return '已是最新'
  if (action === 'init') return count ? '已索引 ' + count + ' 个文件' : '已初始化'
  return count ? '同步 ' + count + ' 个文件' : '已同步'
}

export function createCodegraphRunner({ resolveEntry = resolveCodegraphEntry, runProcess: execute = runProcess, runGit } = {}) {
  const running = new Set()
  return async function sync({ cwd }) {
    const deadline = Date.now() + 180000
    const root = codegraphRoot(cwd)
    const repos = discoverCodegraphTargets(root)
    const keys = [...new Set([root, ...repos.map(r => r.dir)])].map(p => process.platform === 'win32' ? p.toLowerCase() : p)
    if (keys.some(key => running.has(key))) throw failure(409, 'CODEGRAPH_BUSY', '当前工作区正在同步 CodeGraph，请稍候。')
    const entry = resolveEntry()
    if (!entry) throw failure(503, 'CODEGRAPH_NOT_FOUND', CODEGRAPH_INSTALL_HINT)
    keys.forEach(key => running.add(key))
    try {
      const targets = []
      for (const { dir, name, initialized } of repos) {
        const action = initialized ? 'sync' : 'init'
        let indexed = false
        try {
          inspect(codegraphRoot(dir))
          const args = initialized ? ['sync'] : ['init', '-y', '--local-only']
          const repoDeadline = Math.min(deadline, Date.now() + 120000)
          const res = await execute(entry.file, [...entry.args, ...args], { cwd: dir, env: entry.env, timeout: remaining(repoDeadline, 120000) })
          if (res.code) throw Error('index failed')
          indexed = true
          const { status: git } = await ensureCodegraphGitIgnored(dir, { runGit, deadline: repoDeadline })
          const suffix = git === 'excluded' ? '，已写入本地 Git 忽略规则' : git === 'tracked' ? '，索引已被 Git 跟踪' : ''
          targets.push({ name, action, ok: true, git, message: describe(action, res.stdout + '\n' + res.stderr) + suffix })
        } catch (err) {
          const message = err.message === 'timeout' ? '同步超时' : indexed ? '索引已完成，Git 忽略检查失败' : '索引失败'
          targets.push({ name, action, ok: false, message })
        }
      }
      const summary = targets.map(t => t.name + '（' + t.message + '）').join('、')
      const count = targets.filter(t => t.ok).length
      if (!count) return { ok: false, code: 'CODEGRAPH_FAILED', message: 'CodeGraph 失败：' + summary, targets }
      return { ok: true, summary: (count === targets.length ? 'CodeGraph 已完成：' : 'CodeGraph 部分完成：') + summary, targets }
    } finally {
      keys.forEach(key => running.delete(key))
    }
  }
}

export const syncWorkspaceCodegraph = createCodegraphRunner()
