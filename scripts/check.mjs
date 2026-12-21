// Local readiness check. Never invokes a model, prints CLI output or changes a profile.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolveRelayPath, pythonCandidates, DEFAULT_RELAY_PATH } from '../host.js'
import { resolveCodexEntry, buildChildEnv } from '../bridge/codex-runner.mjs'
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
check('Windows', process.platform === 'win32')
check('Node >= 24', Number(process.versions.node.split('.')[0]) >= 24)
for (const name of ['package.json', 'cordis.patch.yml', 'locale/zh.json', 'locale/en.json', 'bridge/relay.py', 'client.js']) check(name, valid(name))
check('Python >= 3.10', pythonCandidates().some(bin => run(bin, ['-B', '-c', 'import sys; sys.exit(sys.version_info < (3,10))'])))
check('使用仓内 Gemini 桥接脚本（检查 DSH_GEMINI_RELAY_PATH）', path.resolve(resolveRelayPath()) === path.resolve(DEFAULT_RELAY_PATH))
const agy = process.env.DSH_AGY_CLI || process.env.DSH_AGY_BIN || path.join(process.env.LOCALAPPDATA || '', 'agy', 'bin', 'agy.exe')
check('Antigravity CLI', run(agy, ['--version']))
const codex = resolveCodexEntry()
const invoke = args => run(codex.command, [...codex.prefixArgs, ...args], buildChildEnv({}, codex))
check('Codex CLI', invoke(['--version']))
check('Codex 登录', invoke(['login','status']))
const profile = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'profiles', 'desktop', 'package.json')
check('DSH Desktop 已初始化', fs.existsSync(profile))
console.log('另行确认 Gemini 登录、DSH 加载和真实对话。')
