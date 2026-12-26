import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createPersonaStore } from '../gateway/personas.mjs'

test('Markdown seeds, cache invalidation and limit', t => {
  const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'persona-'))
  t.after(() => fs.rmSync(baseDir, { recursive: true, force: true }))
  const store = createPersonaStore({ baseDir })
  const { files } = store.ensureFiles()
  assert.equal(files.length, 4)
  for (const f of files) assert.ok(fs.readFileSync(f.path, 'utf8').startsWith('# '))
  const file = files[0].path
  for (const c of ['甲', '乙']) {
    fs.writeFileSync(file, c.repeat(2500))
    fs.utimesSync(file, 100, c === '甲' ? 100 : 200)
    store.ensureFiles()
    assert.equal(store.load(files[0].memberId).content, c.repeat(2500))
  }
  fs.writeFileSync(file, 'a'.repeat(6001))
  assert.equal(store.list()[0].content.length, 6000)
  assert.equal(store.list()[0].truncated, true)
})
