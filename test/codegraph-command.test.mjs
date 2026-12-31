import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { CODEGRAPH_INSTALL_CMD, CODEGRAPH_INSTALL_HINT, isCodegraphAvailable, createCodegraphRunner, discoverCodegraphTargets, ensureCodegraphGitIgnored, resolveCodegraphEntry } from '../gateway/codegraph.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { PROXY_WRITE_PATHS } from '../gateway-proxy.js'

function temp(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'cg-test space & '))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return fs.realpathSync.native(dir)
}
function mkdir(dir, name) {
  const p = join(dir, name)
  fs.mkdirSync(p, { recursive: true })
  return p
}
function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, windowsHide: true, encoding: 'utf8' }).trim()
}
function setupGit(dir) {
  git(dir, 'init', '-q')
  const index = mkdir(dir, '.codegraph')
  fs.writeFileSync(join(index, '.gitignore'), '*\n!.gitignore\n')
  return join(dir, '.git/info/exclude')
}
const resolveEntry = () => ({ file: 'fake', args: [] })
const runGit = async () => ({ stdout: 'false', code: 0 })

test('CLI discovery handles .cmd, default location, explicit executables and missing PATH without a shell', t => {
  const dir = temp(t)
  const root = join(dir, 'codegraph/current')
  const cmd = join(root, 'bin/codegraph.cmd'), script = join(root, 'lib/dist/bin/codegraph.js')
  const node = join(root, 'node.exe'), exe = join(dir, 'codegraph.exe')
  const resolve = env => resolveCodegraphEntry({ env: { LOCALAPPDATA: dir, ...env },
    existsSync: f => [node, cmd, script, exe].includes(f) })
  const entry = resolve({ DSH_CODEGRAPH_BIN: cmd })
  assert.deepEqual(entry, { file: node, args: ['--liftoff-only', '--disable-warning=ExperimentalWarning', '--max-semi-space-size=16', script] })
  assert.deepEqual(resolve({}), entry)
  assert.deepEqual(resolve({ LOCALAPPDATA: root, PATH: join(root, 'bin') }), entry)
  assert.equal(resolve({ DSH_CODEGRAPH_BIN: exe }).file, exe)
  assert.equal(resolve({ LOCALAPPDATA: root, PATH: dir }).file, exe)
  assert.equal(resolve({ LOCALAPPDATA: root }), null)
})

test('discovery prefers root, otherwise selects sorted first-level projects, ignoring links and generated dirs', t => {
  const dir = temp(t)
  assert.deepEqual(discoverCodegraphTargets(dir), [{ dir, name: dir.split(/[\\/]/).pop(), initialized: false, isGit: false }])
  for (const child of ['.cache', 'dist', 'docs', 'node_modules', 'assets', 'tmp', 'nested/deeper', 'z']) mkdir(dir, child + '/.git')
  mkdir(dir, 'a/.codegraph')
  fs.symlinkSync(join(dir, 'z'), join(dir, 'shortcut'), 'junction')
  assert.deepEqual(discoverCodegraphTargets(dir).map(r => r.name), ['a', 'z'])
  for (let i = 0; i < 25; i++) mkdir(dir, 'r-' + i + '/.git')
  assert.equal(discoverCodegraphTargets(dir).length, 20)
  mkdir(dir, '.git')
  assert.deepEqual(discoverCodegraphTargets(dir).map(r => r.dir), [dir])
  fs.symlinkSync(join(dir, 'a'), join(dir, '.codegraph'), 'junction')
  for (const bad of [dir, join(dir, 'shortcut'), '.', '//server/share']) {
    assert.throws(() => discoverCodegraphTargets(bad), { code: 'SESSION_UNAVAILABLE' })
  }
})

test('runner serializes init and sync, parses counts, bounds time and summarizes partial errors without paths', async t => {
  const cwd = temp(t), calls = []
  mkdir(cwd, 'a/.git')
  mkdir(cwd, 'b/.codegraph')
  mkdir(cwd, 'c/.git')
  let active = false
  const sync = createCodegraphRunner({ resolveEntry, runGit, runProcess: async (file, args, opts) => {
    assert.ok(!active && opts.timeout <= 120000 && opts.timeout > 0)
    active = true
    await Promise.resolve()
    calls.push(args)
    active = false
    if (calls.length === 3) throw Error(cwd)
    return { stdout: calls.length === 1 ? 'Indexed 42 files' : 'Synced 2 changed files', stderr: cwd }
  } })
  const result = await sync({ cwd })
  assert.deepEqual(calls, [['init', '-y', '--local-only'], ['sync'], ['init', '-y', '--local-only']])
  assert.equal(result.ok, true)
  assert.match(result.summary, /部分完成.*42.*2.*失败/)
  assert.ok(!JSON.stringify(result).includes('cg-test space'))
  const fail = createCodegraphRunner({ resolveEntry, runProcess: async () => ({ code: 1, stderr: cwd }) })
  assert.equal((await fail({ cwd })).code, 'CODEGRAPH_FAILED')
})

test('workspace lock covers shared child repos, releases after completion, and reports missing CLI', async t => {
  const cwd = temp(t), repo = mkdir(cwd, 'repo')
  mkdir(repo, '.codegraph')
  const gate = Promise.withResolvers()
  const sync = createCodegraphRunner({ resolveEntry, runGit, runProcess: () => gate.promise })
  const first = sync({ cwd })
  for (const path of [cwd, repo]) await assert.rejects(sync({ cwd: path }), { status: 409, code: 'CODEGRAPH_BUSY' })
  gate.resolve({ stdout: 'Already up to date' })
  assert.match((await first).summary, /已是最新/)
  assert.ok((await sync({ cwd })).ok)
  await assert.rejects(createCodegraphRunner({ resolveEntry: () => null })({ cwd }), { status: 503, code: 'CODEGRAPH_NOT_FOUND' })
})

test('time budget caps later repositories and never starts another process past the deadline', async t => {
  const cwd = temp(t)
  for (const name of ['a', 'b', 'c']) mkdir(cwd, name + '/.codegraph')
  let now = 0
  t.mock.method(Date, 'now', () => now)
  const timeouts = []
  const sync = createCodegraphRunner({ resolveEntry, runGit, runProcess: async (_, args, { timeout }) => {
    timeouts.push(timeout)
    now += timeouts.length === 1 ? 110000 : timeout
    return { stdout: 'Already up to date' }
  } })
  const result = await sync({ cwd })
  assert.deepEqual(timeouts, [120000, 70000])
  assert.deepEqual(result.targets.map(r => r.message), ['已是最新', '同步超时', '同步超时'])
})

test('Git local exclude is idempotent, preserves existing content and leaves status clean', async t => {
  const dir = temp(t)
  assert.equal((await ensureCodegraphGitIgnored(dir)).status, 'not_git')
  const file = setupGit(dir)
  fs.writeFileSync(file, '# existing')
  assert.equal((await ensureCodegraphGitIgnored(dir)).status, 'excluded')
  for (const name of ['.codegraph', '.codegraph/.gitignore']) git(dir, 'check-ignore', '-q', name)
  assert.equal(git(dir, 'status', '--porcelain'), '')
  assert.equal((await ensureCodegraphGitIgnored(dir)).status, 'already_ignored')
  assert.equal(fs.readFileSync(file, 'utf8'), '# existing\n# CodeGraph local index\n.codegraph/\n')
  assert.equal(fs.existsSync(join(dir, '.gitignore')), false)
})

test('Git respects previously ignored and tracked files', async t => {
  const dir = temp(t), file = setupGit(dir)
  const before = fs.readFileSync(file)
  fs.writeFileSync(join(dir, '.gitignore'), '.codegraph/\n')
  assert.equal((await ensureCodegraphGitIgnored(dir)).status, 'already_ignored')
  git(dir, 'add', '-f', '.codegraph/.gitignore')
  const status = git(dir, 'status', '--porcelain')
  assert.equal((await ensureCodegraphGitIgnored(dir)).status, 'tracked')
  assert.equal(git(dir, 'status', '--porcelain'), status)
  assert.deepEqual(fs.readFileSync(file), before)
  assert.equal(fs.readFileSync(join(dir, '.gitignore'), 'utf8'), '.codegraph/\n')
})

test('Git linked worktrees use common info/exclude', async t => {
  const dir = temp(t), main = mkdir(dir, 'main'), tree = join(dir, 'worktree')
  const file = setupGit(main)
  git(main, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-qm', 'test')
  git(main, 'worktree', 'add', '--detach', '-q', tree)
  fs.writeFileSync(join(mkdir(tree, '.codegraph'), '.gitignore'), '*\n!.gitignore\n')
  assert.equal((await ensureCodegraphGitIgnored(tree)).status, 'excluded')
  assert.match(fs.readFileSync(file, 'utf8'), /\.codegraph\/\n$/)
  assert.equal(git(tree, 'status', '--porcelain'), '')
})

test('Git refuses redirected exclude files', async t => {
  const dir = temp(t), file = setupGit(dir)
  const original = fs.readFileSync(file)
  fs.linkSync(file, join(dir, 'other'))
  await assert.rejects(ensureCodegraphGitIgnored(dir))
  assert.deepEqual(fs.readFileSync(file), original)
})

test('POST accepts exactly one trusted identifier, resolves cwd and sanitizes failures', async t => {
  const cwd = temp(t), url = '/agy-panel/api/fs/codegraph-sync'
  assert.ok(PROXY_WRITE_PATHS.includes(url))
  let calls = 0, code = ''
  const api = createGroupResource({ server: { getPort: () => 18080, getProtocol: () => 'http:' },
    store: { getGroupMeta: key => key === 'g' ? { cwd } : null },
    resolveCwdForSession: id => id === 'session' ? cwd : '.',
    syncCodegraph: async args => {
      calls++
      assert.deepEqual(args, { cwd })
      if (code) throw Object.assign(Error(cwd), { code, status: 409 })
      return { ok: true, summary: 'OK' }
    },
  })
  const post = async (body, expected) => {
    const response = await api(new Request('http://127.0.0.1:18080' + url, { method: 'POST',
      headers: { host: '127.0.0.1:18080', 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
      body: JSON.stringify(body) }))
    assert.equal(response.status, expected)
    const data = await response.json()
    assert.ok(!JSON.stringify(data).includes('cg-test space'))
    return data
  }
  for (const body of [{}, [], { cwd }, { group_id: 'g', path: cwd }, { group_id: 'g', anchor_session_id: 'session' },
    { group_id: 1 }, { anchor_session_id: 'bad' }]) await post(body, 400)
  await post({ group_id: 'unknown' }, 404)
  assert.equal(calls, 0)
  await post({ group_id: 'g' }, 200)
  await post({ anchor_session_id: 'session' }, 200)
  for (const [name, status] of [['CODEGRAPH_BUSY', 409], ['CODEGRAPH_NOT_FOUND', 503], ['UNKNOWN', 500]]) {
    code = name
    const result = await post({ group_id: 'g' }, status)
    if (name === 'CODEGRAPH_NOT_FOUND') {
      assert.deepEqual(result, { ok: false, code: name, message: CODEGRAPH_INSTALL_HINT, installCommand: CODEGRAPH_INSTALL_CMD })
      assert.equal(result.installCommand, 'npm install -g @colbymchenry/codegraph')
      assert.ok(result.message.includes(result.installCommand))
      assert.doesNotMatch(result.message, /https?:\/\/|[a-z]:[\\/]/i)
    }
  }
  assert.equal(calls, 5)
})

test('npm global installation works via APPDATA, custom PATH shim and explicit .cmd without invoking a shell', t => {
  const base = temp(t), prefix = join(base, 'npm'), cmd = join(prefix, 'codegraph.cmd')
  const script = join(prefix, 'node_modules/@colbymchenry/codegraph/dist/bin/codegraph.js')
  const runtime = process.platform === 'win32' ? 'node.exe' : 'node'
  const node = join(prefix, runtime), installed = join(base, 'nodejs', runtime)
  const files = new Set([cmd])
  const options = env => ({ env: { LOCALAPPDATA: base, ...env }, existsSync: file => files.has(file) })
  assert.equal(isCodegraphAvailable(options({ PATH: prefix })), false)
  files.add(script)
  files.add(installed)
  const expected = { file: installed, args: [script] }
  assert.deepEqual(resolveCodegraphEntry(options({ APPDATA: base, ProgramFiles: base })), expected)
  assert.deepEqual(resolveCodegraphEntry(options({ PATH: prefix, ProgramFiles: base })), expected)
  assert.deepEqual(resolveCodegraphEntry(options({ DSH_CODEGRAPH_BIN: cmd, ProgramFiles: base })), expected)
  files.add(node)
  assert.deepEqual(resolveCodegraphEntry(options({ PATH: prefix, ProgramFiles: base })), { file: node, args: [script] })
})

test('same runner detects an npm install after a miss and passes the Electron fallback to the child only', async t => {
  const base = temp(t), cwd = mkdir(base, 'project')
  const opts = { env: { LOCALAPPDATA: base, APPDATA: base }, execPath: process.execPath }
  const sync = createCodegraphRunner({ resolveEntry: () => resolveCodegraphEntry(opts), runGit })
  const previous = process.env.ELECTRON_RUN_AS_NODE
  assert.equal(isCodegraphAvailable(opts), false)
  await assert.rejects(sync({ cwd }), { status: 503, code: 'CODEGRAPH_NOT_FOUND', message: CODEGRAPH_INSTALL_HINT })
  const bin = mkdir(base, 'npm/node_modules/@colbymchenry/codegraph/dist/bin')
  const script = join(bin, 'codegraph.js')
  fs.writeFileSync(script, [
    "if (process.env.ELECTRON_RUN_AS_NODE !== '1') process.exit(2)",
    "if (process.argv.slice(2).join(' ') !== 'init -y --local-only') process.exit(3)",
    "console.log('Indexed 7 files')",
  ].join('\n'))
  assert.equal(isCodegraphAvailable(opts), true)
  assert.deepEqual(resolveCodegraphEntry(opts), { file: process.execPath, args: [script], env: { ELECTRON_RUN_AS_NODE: '1' } })
  assert.match((await sync({ cwd })).summary, /已索引 7 个文件/)
  assert.equal(process.env.ELECTRON_RUN_AS_NODE, previous)
  fs.unlinkSync(script)
  assert.equal(isCodegraphAvailable(opts), false)
})

test('rooms and group snapshots recheck CodeGraph availability without mutating other capabilities', async () => {
  let available = false, probes = 0
  const existing = Object.freeze({ gemini: true, relayBridge: false })
  const api = createGroupResource({
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
    store: { listGroupSummaries: () => [{ id: 'g' }] },
    runner: { capabilities: () => existing },
    checkCodegraph: () => { probes++; return available },
  })
  for (available of [false, true, false]) {
    for (const kind of ['rooms', 'group']) {
      const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/' + kind + '/snapshot',
        { headers: { host: '127.0.0.1:18080' } }))
      assert.equal(res.status, 200)
      assert.deepEqual((await res.json()).capabilities, { ...existing, codegraph: available })
    }
  }
  assert.equal(probes, 6)
})
