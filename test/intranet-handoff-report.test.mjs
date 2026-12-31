import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import http from 'node:http'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createRelayAdapter, hostErrorEvent } from '../gateway/dsh-host.mjs'
import { hostAdapter } from '../gateway/adapters/dsh-adapter.mjs'
import { buildSlimMemberPrompt, buildMemberDeltaSection, computeMemberPromptFingerprint } from '../gateway/runner-prompt.mjs'
import { MAX_HANDOFF_REPORT_BYTES, resolveHandoffReportFile } from '../gateway/intranet-report.mjs'

const code = '1234' + '5678'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const target = 'ds_intranet'
const report = 'docs/reports/test.md'
const content = '业务联系 13800000000\nconst key = "PLACEHOLDER"'

function fixture(t) {
  const root = fs.mkdtempSync(join(tmpdir(), 'handoff-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const cwd = join(root, 'work'), localPath = join(cwd, report)
  fs.mkdirSync(join(cwd, 'docs/reports'), { recursive: true })
  fs.writeFileSync(localPath, content)
  return { root, cwd, localPath }
}

test('report containment, path policy, privacy and digest', t => {
  const { root, cwd, localPath } = fixture(t)
  const check = report => resolveHandoffReportFile({ cwd, report, activeCodes: [code] })
  const file = check(report)
  assert.equal(file.ok, true)
  assert.equal(file.remotePath, report)
  assert.equal(file.sha256, sha(content))
  assert.equal(file.size, Buffer.byteLength(content))
  assert.deepEqual(check(localPath), file)
  assert.deepEqual(check(report.replaceAll('/', '\\')), file)
  const outside = join(root, 'outside.md')
  fs.writeFileSync(outside, content)
  fs.symlinkSync(root, join(cwd, 'escape'), 'junction')
  for (const [path, expected] of [
    [outside, 'REPORT_OUTSIDE_WORKSPACE'], ['../outside.md', 'REPORT_OUTSIDE_WORKSPACE'],
    ['escape/outside.md', 'REPORT_SYMLINK'], ['none', 'REPORT_NOT_FOUND'], ['docs', 'REPORT_NOT_FILE'],
    ...['.env', '.env.local', '.git/config', '.dsh/settings', 'relay.config.json', 'runtime.json', 'test.key', 'A.PEM']
      .map(p => [p, 'REPORT_SENSITIVE_PATH']),
    ...['a:b', 'a\0b', 'NUL.md', 'docs/LPT1.txt', 'docs./test.md'].map(p => [p, 'REPORT_INVALID_PATH']),
  ]) {
    const result = check(path)
    assert.equal(result.code, expected, path)
    assert.ok(!result.message.includes(root))
  }
  for (const text of ['[关于你的私下了解]', '-----BEGIN OPENSSH PRIVATE KEY-----', code, '/relay ' + '9'.repeat(8)]) {
    fs.writeFileSync(localPath, text)
    assert.equal(check(report).code, 'REPORT_SENSITIVE_CONTENT')
  }
  fs.truncateSync(localPath, MAX_HANDOFF_REPORT_BYTES + 1)
  assert.equal(check(report).code, 'REPORT_TOO_LARGE')
})

test('local memory hint refreshes local config only, intranet delivery and history remain isolated', async () => {
  for (const [id, channel] of [[target, 'intranet'], ['deepseek', 'intranet'], ['deepseek', 'local'], ['gemini', 'agy'], ['codex', 'codex']]) {
    const member = { id }, group = { id: 'g' }
    const remote = channel === 'intranet'
    const old = sha(JSON.stringify({ v: remote ? 7 : 6, groupId: 'g', groupName: '', memberId: id, displayName: '', provider: '', channel })).slice(0, 24)
    assert.equal(computeMemberPromptFingerprint({ member, group, channel }) !== old, !remote)
    const messages = [{ role: 'user', text: 'x'.repeat(500) }]
    const deltaLines = await buildMemberDeltaSection({ messages, memberId: id, channel })
    assert.equal(deltaLines.includes('read_group_history'), !remote)
    const prompt = buildSlimMemberPrompt({ group, member, channel, includeConfig: true, deltaLines })
    assert.equal(prompt.includes('search_user_memory'), !remote)
    assert.equal(prompt.includes('长交付落盘 docs/reports/'), !remote)
    assert.equal(prompt.includes('直接写在回复正文里'), remote)
  }
})

async function setup(t, mode) {
  const { cwd, localPath } = fixture(t)
  const store = createGroupStore(cwd)
  const { id } = store.createGroup({ name: 'test', anchorSessionId: 'hub', cwd })
  const auto = mode === 'auto'
  const pending = ['approval', 'denied', 'expired'].includes(mode)
  store.updateGroup(id, { autoHandoff: auto, approval: pending ? 'intranet' : 'local' })
  if (mode === 'missing') fs.unlinkSync(localPath)
  if (mode === 'sensitive') fs.writeFileSync(localPath, '[关于你的私下了解]')
  const calls = [], approval = Promise.withResolvers()
  const bridge = {
    async pushHostFile(args) {
      if (mode === 'failed') throw Object.assign(Error('unsafe ' + cwd + code), { code: 'PUSH_FAILED' })
      return { request_id: 'r-push', state: pending ? 'pending' : 'completed', verification_code: pending ? code : undefined,
        remote_path: args.remotePath, size: Buffer.byteLength(content), sha256: args.sha256 }
    },
    async waitTerminal() {
      if (mode === 'approval') await approval.promise
      return { state: ['denied', 'expired'].includes(mode) ? mode : 'completed' }
    },
  }
  if (mode === 'unsupported') delete bridge.pushHostFile
  const adapter = createRelayAdapter(bridge)
  let childRunId
  const server = http.createServer(async (req, res) => {
    const send = event => res.write(JSON.stringify(event) + '\n')
    let raw = ''
    req.setEncoding('utf8')
    for await (const part of req) raw += part
    const args = JSON.parse(raw)
    calls.push({ route: req.url, args, codeActive: runner.hasCode(childRunId, target) })
    res.writeHead(200, { 'content-type': 'application/x-ndjson' })
    try {
      const result = req.url === '/intranet/push'
        ? await adapter.pushIntranet({ ...args, onCode: (...verification) => send({ verification }),
            onStatus: (status, info) => send({ status, info }) })
        : { text: 'ok' }
      send({ type: 'done', result })
    } catch (err) {
      send(hostErrorEvent(err))
    }
    res.end()
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { relay } = hostAdapter({ url: 'http://127.0.0.1:' + server.address().port, token: 'fixture' })
  const handoff = { to: target, task: '复核', report: localPath }
  const runner = createGroupRunner({
    store, autoSeed: false, adapters: { relay, deepseek: { isAvailable: () => true, async callLocal() {
      if (mode === 'legacy') return { text: '旧格式\n<!-- GROUP_HANDOFF ' + JSON.stringify(handoff) + ' -->' }
      runner.stageHandoff(handoff)
      return { text: '已交接' }
    } } },
  })
  t.after(async () => {
    approval.resolve()
    runner.stop()
    await runner.waitIdle()
    server.close()
    await store.flushAll()
  })
  await runner.enqueueMessage({ groupId: id, text: '核对', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  const card = store.getGroupDetail(id).messages.find(m => m.handoff)
  assert.equal(card.handoff.report, report)
  childRunId = (await runner.triggerHandoff(id, card.id, auto)).childRunId
  const child = () => store.getRun(id, childRunId)
  assert.equal(child().handoffChain.report, mode === 'legacy' ? undefined : report)
  return { runner, calls, child, approval, cwd, id }
}

for (const mode of ['auto', 'manual', 'approval', 'unsupported', 'missing', 'sensitive', 'denied', 'expired', 'failed', 'legacy']) {
  test('report dispatch via NDJSON: ' + mode, { timeout: 6000 }, async t => {
    const { runner, calls, child, approval, cwd, id } = await setup(t, mode)
    if (mode === 'approval') {
      for (let i = 0; i < 200 && !runner.hasCode(child().id, target); i++) await delay(5)
      assert.equal(runner.hasCode(child().id, target), true)
      assert.match(child().members[0].waitReason, /批准同步交接报告/)
      assert.equal(calls.length, 1)
      approval.resolve()
    }
    await runner.waitIdle()
    const run = child()
    assert.ok(!JSON.stringify(run).includes(code) && !JSON.stringify(run).includes(cwd))
    assert.equal(runner.hasCode(run.id, target), false)
    const push = !['missing', 'sensitive', 'legacy'].includes(mode)
    const turn = ['auto', 'manual', 'approval', 'unsupported', 'legacy'].includes(mode)
    assert.deepEqual(calls.map(c => c.route), [...(push ? ['/intranet/push'] : []), ...(turn ? ['/intranet/turn'] : [])])
    if (push) {
      assert.equal(calls[0].args.sha256, sha(content))
      assert.equal(calls[0].args.remotePath, report)
    }
    assert.equal(run.members[0].status, turn ? 'done' : 'failed')
    if (turn) {
      const { args, codeActive } = calls.at(-1)
      assert.equal(codeActive, false)
      assert.ok(!args.prompt.includes(cwd) && !args.prompt.includes(code))
      if (mode === 'unsupported') assert.match(args.prompt, /该文件未推送/)
      else if (mode !== 'legacy') assert.ok(args.prompt.includes('[交接参考报告已同步到内网工作区：' + report))
    }
    if (mode === 'manual') {
      calls.length = 0
      await runner.enqueueMessage({ groupId: id, text: '请接手：复核（参考报告：' + report + '）', override: { members: [target] } })
      await runner.waitIdle()
      assert.deepEqual(calls.map(c => c.route), ['/intranet/turn'])
    }
  })
}

test('unlimited push retries only timeout slices and cancels on abort', async () => {
  const ctrl = new AbortController()
  let tries = 0, cancelled
  const adapter = createRelayAdapter({
    pushHostFile: async () => ({ state: 'pending', request_id: 'r' }),
    async waitTerminal() {
      if (++tries === 2) ctrl.abort()
      throw Object.assign(Error(), { name: 'TimeoutError' })
    },
    cancelLocalWaiting(id) { cancelled = id },
  })
  await assert.rejects(adapter.pushIntranet({ timeoutMs: null, signal: ctrl.signal }), { name: 'AbortError' })
  assert.equal(tries, 2)
  assert.equal(cancelled, 'r')
  assert.equal(hostErrorEvent({ code: 'bad code', message: code }).code, undefined)
})
