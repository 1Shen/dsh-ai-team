import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openDb, meta, transaction, sqlDocuments, saveDm } from '../gateway/db.mjs'

test('WAL document, message projection and mutable cache recover from aborted writes and reopen', t => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-db-recovery-'))
  const file = join(dir, 'test.db')
  let db = openDb(file)
  t.after(() => {
    if (db.isOpen) db.close()
    rmSync(dir, {recursive:true,force:true,maxRetries:5,retryDelay:50})
  })
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal')
  const doc = sqlDocuments(db)('g-test.json', () => ({messages:[]}))
  const stable = { messages: [{id:'one',text:'group'}, {id:'two',channelId:'dm:gemini',text:'private'}] }
  doc.set(structuredClone(stable))
  saveDm(db,'gemini',{})
  const check = () => {
    assert.deepEqual(meta(db,'doc:g-test'),stable)
    assert.deepEqual(doc.get(),stable)
    assert.deepEqual(db.prepare('SELECT channel_id FROM messages ORDER BY id').all().map(m=>m.channel_id),
      ['g-test:group','g-test:dm:gemini'])
  }
  check()
  db.exec("CREATE TRIGGER reject_message BEFORE INSERT ON messages BEGIN SELECT RAISE(ROLLBACK,'write denied'); END")
  doc.get().messages[0].text = 'unsaved'
  assert.throws(() => doc.touch(), /write denied/)
  check()
  db.exec('DROP TRIGGER reject_message')
  assert.throws(() => transaction(db, () => {
    doc.set({messages:[]})
    throw new Error('outer failure')
  }), /outer failure/)
  check()
  db.close()
  db = openDb(file)
  check()
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
})
