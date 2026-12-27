import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const assets = fileURLToPath(new URL('../assets/', import.meta.url))
const ORIGINAL = {
  'codex.png': ['F80BCCD96D090E3805414C4A23C94743739EED60CFB88D1A83098C407CDF5542', 36173],
  'deepseek.png': ['DCC456613DBB1102A4B7EF636A8B622371E33B763489D6249C434FB54248BA5C', 255988],
  'gemini.png': ['6D06CD93AFF6125A0A1B4B2DF362241DE5ED19699DFB608BB49107DA65D05A33', 182049],
  'intranet.png': ['0E4DC2041B58F4C4F0FEDCD48F6989D9A4FDE366233B110438E8C3C743DDA1EE', 362691],
}
test('original employee avatars are present and not letter placeholders', () => {
  for (const [name, [sha, size]] of Object.entries(ORIGINAL)) {
    const file = path.join(assets, name)
    assert.ok(fs.existsSync(file), name + ' exists')
    const buf = fs.readFileSync(file)
    assert.equal(buf.length, size, name + ' byte size')
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex').toUpperCase(), sha, name + ' original hash')
    assert.ok(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), name + ' is PNG')
  }
  const notice = fs.readFileSync(path.join(assets, 'codex-avatar-NOTICE.txt'), 'utf8')
  assert.match(notice, /ops\/dsh-ai-team\/assets\/codex\.png/)
  assert.match(notice, /not placed in the public domain/i)
})
