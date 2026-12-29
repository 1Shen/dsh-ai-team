// Local readiness check. Never invokes a model, prints CLI output or changes a profile.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { resolveCodexEntry, buildChildEnv } from '../gateway/adapters/codex-adapter.mjs'
import { openDb } from '../gateway/db.mjs'
import '../index.js'

const root = fileURLToPath(new URL('../', import.meta.url))
function check(label, ok) {
  console.log((ok ? 'OK   ' : 'FAIL ') + label)
  if (!ok) process.exitCode = 1
}
function run(bin, args, env = process.env) {
  return spawnSync(bin, args, { env, timeout: 10000, windowsHide: true, stdio: 'ignore' }).status === 0
}
function valid(name) {
  try {
    const text = fs.readFileSync(path.join(root, name), 'utf8')
    if (text.startsWith('\uFEFF')) return false
    if (name.endsWith('.json')) JSON.parse(text)
    return true
  } catch { return false }
}
function countLines(file) {
  const text = fs.readFileSync(file, 'utf8')
  return text.split(/\r?\n/).length - (text.endsWith('\n') ? 1 : 0)
}
function collect(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.codegraph', 'docs'].includes(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collect(full, out)
    else if (/\.(?:js|mjs|cjs|json|yml|yaml)$/.test(entry.name)) out.push(full)
  }
  return out
}
const sourceFiles = collect(root)
const relative = file => path.relative(root, file).replace(/\\/g, '/')
const bomFiles = sourceFiles.filter(file => fs.readFileSync(file).subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])))
const gatewayFiles = sourceFiles.filter(file => relative(file).startsWith('gateway/'))
const tooLarge = gatewayFiles.filter(file => countLines(file) > 800).map(relative)
const shellLines = ['index.js', 'gateway-proxy.js'].reduce((sum, name) => sum + countLines(path.join(root, name)), 0)
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const clientDir = path.join(root, 'src', 'client')
const clientSourceFiles = fs.existsSync(clientDir) ? fs.readdirSync(clientDir).map(name => path.join(clientDir, name)) : []

const nonLf = [...new Set([...sourceFiles, ...clientSourceFiles])].filter(file => fs.readFileSync(file).includes(13))
check('source/config LF' + (nonLf.length ? ' (' + nonLf.map(relative).join(', ') + ')' : ''), nonLf.length === 0)
check('Windows', process.platform === 'win32')
check('Node >= 24', Number(process.versions.node.split('.')[0]) >= 24)
for (const name of ['package.json', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'gateway/server.mjs', 'gateway/db.mjs', 'gateway/memory-distiller.mjs', 'gateway/text-clean.mjs', 'gateway/handoff.mjs', 'build.mjs', 'dist/client.js', 'src/client/index.js', 'src/client/i18n.js', 'src/client/api.js', 'src/client/primitives.js', 'src/client/markdown.js', 'src/client/navigation.js', 'src/client/turn-stream.js', 'src/client/voice.js', 'src/client/composer-shell.js', 'src/client/workspace-gemini.js', 'src/client/workspace-codex.js', 'src/client/workspace-remote.js', 'src/client/group-composer.js', 'src/client/group-messages.js', 'src/client/page-layout.js', 'src/client/page-state.js', 'src/client/group.js', 'src/client/drawers.js', 'src/client/deepseek-embed.js', 'src/client/styles.css', 'AGENTS.md']) check(name, valid(name))
check('all source/config files UTF-8 without BOM' + (bomFiles.length ? ' (' + bomFiles.map(relative).join(', ') + ')' : ''), bomFiles.length === 0)
{
  const noBom = file => !fs.readFileSync(file).subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))
  const clientBom = [path.join(root, 'build.mjs'), path.join(root, 'dist', 'client.js'), ...clientSourceFiles].filter(file => fs.existsSync(file) && !noBom(file))
  check('src/client/* (js + css), build.mjs and dist/client.js UTF-8 without BOM' + (clientBom.length ? ' (' + clientBom.map(relative).join(', ') + ')' : ''), clientSourceFiles.length >= 13 && clientBom.length === 0)
}
check('legacy monolithic client.js removed', !fs.existsSync(path.join(root, 'client.js')))
check('package.json client build wiring: ./client -> ./dist/client.js, files ship dist + src/client + build.mjs, deps 0, esbuild devDependency',
  packageJson.exports && packageJson.exports['./client'] === './dist/client.js'
  && Array.isArray(packageJson.files) && packageJson.files.includes('dist/client.js') && packageJson.files.includes('src/client/') && packageJson.files.includes('build.mjs') && !packageJson.files.includes('client.js')
  && !!packageJson.devDependencies && typeof packageJson.devDependencies.esbuild === 'string'
  && (!packageJson.dependencies || Object.keys(packageJson.dependencies).length === 0))
{
  const distPath = path.join(root, 'dist', 'client.js')
  const before = fs.readFileSync(distPath)
  const built = fs.existsSync(path.join(root, 'build.mjs')) && run(process.execPath, [path.join(root, 'build.mjs')])
  const after = fs.existsSync(distPath) ? fs.readFileSync(distPath) : Buffer.alloc(0)
  check('npm run build reproduces dist/client.js byte-for-byte', built && before.equals(after))
}
check('node:sqlite', typeof DatabaseSync === 'function')
check('gateway syntax', ['gateway/server.mjs', 'gateway/db.mjs', 'gateway/memory-distiller.mjs', 'gateway/text-clean.mjs', 'gateway/handoff.mjs']
  .every(name => run(process.execPath, ['--check', path.join(root, name)])))
check('runtime dependencies zero', !packageJson.dependencies || Object.keys(packageJson.dependencies).length === 0)
check('gateway single file <= 800 lines' + (tooLarge.length ? ' (' + tooLarge.join(', ') + ')' : ''), tooLarge.length === 0)
check('memory-distiller <= 420 lines (' + countLines(path.join(root, 'gateway/memory-distiller.mjs')) + ')', countLines(path.join(root, 'gateway/memory-distiller.mjs')) <= 420)
check('handoff <= 230 lines (' + countLines(path.join(root, 'gateway/handoff.mjs')) + ')', countLines(path.join(root, 'gateway/handoff.mjs')) <= 230)
check('index + gateway-proxy <= 600 lines (' + shellLines + ')', shellLines <= 600)
{
  const db = openDb(':memory:')
  const names = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','trigger')").all().map(row => row.name))
  db.close()
  check('SQLite memory schema + FTS5 triggers', ['user_memories', 'user_memories_fts', 'memory_revisions', 'distill_cursors', 'user_memories_fts_ai', 'user_memories_fts_ad', 'user_memories_fts_au'].every(name => names.has(name)))
}
const agy = process.env.DSH_AGY_CLI || process.env.DSH_AGY_BIN || path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe')
check('Antigravity CLI', run(agy, ['--version']))
check('agy acp', run(agy, ['acp', '--help']))
const codex = resolveCodexEntry()
const invoke = args => run(codex.command, [...codex.prefixArgs, ...args], buildChildEnv({}, codex))
check('Codex CLI', invoke(['--version']))
check('Codex 登录', invoke(['login', 'status']))
const profile = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'profiles', 'desktop', 'package.json')
check('DSH Desktop 已初始化', fs.existsSync(profile))
console.log('另行确认 Gemini 登录、DSH 加载和真实对话。')
