import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createUserMemoryDistiller, buildPersonalMemoryPrefix } from '../user-memory-distiller.js'

test('real Git migration, batch, idle, isolation, cursor and revert', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'memory-'))
  const repoDir = path.join(dir, 'repo')
  const legacyMemoriesPath = path.join(dir, 'memories.json')
  const memories = ['profile','habit','rule','task','profile'].map((kind, i) => ({
    kind, scope: i === 3 ? 'group:a' : 'global', confidence: i === 4 ? 'inferred' : 'confirmed',
    content: 'entry' + i, ['privacy' + 'Category']: 'health',
  }))
  fs.writeFileSync(legacyMemoriesPath, JSON.stringify({ memories }))
  let calls = 0, timer, fail = false
  const clock = { setTimeout(fn, delay) { timer = { fn, delay } }, clearTimeout() {} }
  const options = { repoDir, legacyMemoriesPath, clock, callLlm: async () => {
    calls++
    if (fail) throw Error('offline')
    return JSON.stringify({ summary: 'preferences', userCoreAppend: ['brief' + calls],
      journalEntries: ['today'], bondAppend: ['agreement'] })
  } }
  const d = createUserMemoryDistiller(options)
  t.after(async () => { await d.dispose(); fs.rmSync(dir, { recursive: true, force: true }) })
  await d.ensureInit()
  await createUserMemoryDistiller(options).ensureInit()
  assert.equal(fs.readFileSync(legacyMemoriesPath + '.legacy-backup', 'utf8'), JSON.stringify({ memories }))
  const first = await d.getSummary()
  assert.equal(first.files.userCore, '- entry0\n- entry1\n- entry2\n')
  assert.equal(first.commits.length, 2)
  assert.deepEqual(Object.keys(first.files.bonds), ['deepseek','gemini','codex'])
  assert.equal(fs.readdirSync(path.join(repoDir, 'journal')).length, 1)
  const turn = { memberId: 'gemini', sourceKey: 'dm:gemini:test', userText: 'short', assistantText: 'yes' }
  d.recordTurn({ ...turn, turnId: 'x', memberId: 'ds_intranet' })
  d.recordTurn({ ...turn, turnId: 'y', channel: 'intranet' })
  assert.equal((await d.flushNow()).ran, false)
  assert.equal(fs.existsSync(path.join(repoDir, 'bonds/ds_intranet.md')), false)
  for (let i = 1; i <= 6; i++) d.recordTurn({ ...turn, turnId: String(i) })
  assert.equal(calls, 0)
  assert.equal((await d.flushNow()).ran, false)
  assert.equal(calls, 1)
  const summary = await d.getSummary()
  assert.match(summary.files.userCore, /brief1/)
  assert.match(summary.files.bonds.gemini, /agreement/)
  assert.match(summary.files.latestJournal, /today/)
  assert.match(buildPersonalMemoryPrefix({ repoDir, memberId: 'gemini' }), /agreement/)
  assert.equal(execFileSync('git', ['status','--porcelain'], { cwd: repoDir }).length, 0)
  await assert.rejects(d.revertCommit('--help'))
  await d.revertCommit(summary.commits[0].hash)
  assert.equal((await d.getSummary()).files.userCore, first.files.userCore)
  d.recordTurn({ ...turn, turnId: '1' })
  await d.flushNow()
  assert.equal(calls, 1)
  const cursor = () => fs.readFileSync(path.join(repoDir, '.distill-cursor.json'), 'utf8')
  const prev = cursor()
  fail = true
  d.recordTurn({ ...turn, turnId: '7' })
  assert.equal(timer.delay, 600000)
  timer.fn()
  await d.flushNow()
  assert.equal(calls, 3)
  fail = false
  await d.flushNow()
  assert.notEqual(cursor(), prev)
  fail = true
  const current = cursor()
  d.recordTurn({ ...turn, turnId: '8' })
  await d.flushNow()
  assert.equal(cursor(), current)
})
