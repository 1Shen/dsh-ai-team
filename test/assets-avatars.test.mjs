import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const assets = fileURLToPath(new URL('../assets/', import.meta.url))
const AVATARS = ['codex.png', 'deepseek.png', 'gemini.png', 'intranet.png']

test('public employee avatars are valid PNG files and custom avatar guide exists', () => {
  for (const name of AVATARS) {
    const file = path.join(assets, name)
    assert.ok(fs.existsSync(file), name + ' exists')
    const buf = fs.readFileSync(file)
    assert.ok(buf.length > 1000, name + ' non-empty PNG')
    assert.ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), name + ' is PNG')
  }
  assert.equal(fs.existsSync(path.join(assets, 'codex-avatar-NOTICE.txt')), false, 'local-only notice must not be in public repo')
  const readme = fs.readFileSync(path.join(assets, 'README.md'), 'utf8')
  for (const name of AVATARS) assert.ok(readme.includes(name), 'assets/README.md documents ' + name)
})
