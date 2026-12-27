import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { cleanVoiceText, normalizeCleanupMeta } from '../gateway/text-clean.mjs'

test('conservative voice cleanup removes fillers/stutters and protects code, quotes, paths, mentions', () => {
  const cleaned = cleanVoiceText('嗯，这个这个方案请继续', { enabled: true })
  assert.equal(cleaned.modelText, '这个方案请继续')
  assert.equal(cleaned.changed, true)
  assert.ok(cleaned.removedChars > 0)
  assert.equal(cleaned.version, 1)
  const off = cleanVoiceText('嗯，这个这个方案请继续', { enabled: false })
  assert.equal(off.modelText, '嗯，这个这个方案请继续')
  assert.equal(off.changed, false)
  const protectedText = '嗯，请看 `嗯，这个这个` 和 "这个这个" 以及 https://example.com/a 和 C:\\tmp\\a.txt 与 @爱称'
  const kept = cleanVoiceText(protectedText)
  assert.ok(kept.modelText.includes('`嗯，这个这个`'))
  assert.ok(kept.modelText.includes('"这个这个"'))
  assert.ok(kept.modelText.includes('https://example.com/a'))
  assert.ok(kept.modelText.includes('C:\\tmp\\a.txt'))
  assert.ok(kept.modelText.includes('@爱称'))
  assert.ok(!kept.modelText.startsWith('嗯'))
  assert.equal(cleanVoiceText('嗯嗯，好的').modelText, '好的')
  assert.deepEqual(normalizeCleanupMeta({ changed: true, removedChars: 2, originalChars: 10, cleanedChars: 8 }),
    { enabled: true, changed: true, removedChars: 2, originalChars: 10, cleanedChars: 8, version: 1 })
  assert.equal(normalizeCleanupMeta(null), null)
})

test('room voiceCleanup, useRawText and route forwarding keep raw text for display and cleaned modelText', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-voice-'))
  const store = createGroupStore(dir)
  const { id } = store.createGroup({ name: 'voice', anchorSessionId: 'anchor-voice', cwd: dir })
  assert.equal(store.getGroupMeta(id).voiceCleanup, true)
  const prompts = []
  const runner = createGroupRunner({ store, autoSeed: false, adapters: {
    deepseek: { isAvailable: () => true, callLocal: async ({ prompt }) => { prompts.push(prompt); return { text: 'ok' } } },
  } })
  t.after(async () => { runner.stop(); await runner.waitIdle(); await store.flushAll(); fs.rmSync(dir, { recursive: true, force: true }) })
  const raw = '嗯，这个这个方案请继续'
  await runner.enqueueMessage({ groupId: id, text: raw, override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.ok(prompts[0].endsWith('这个方案请继续'))
  assert.doesNotMatch(prompts[0], /嗯，这个这个方案/)
  let detail = store.getGroupDetail(id)
  const userMsg = detail.messages.find(m => m.role === 'user')
  assert.equal(userMsg.text, raw)
  assert.equal(userMsg.modelText, '这个方案请继续')
  assert.equal(userMsg.cleanup.enabled, true)
  assert.equal(userMsg.cleanup.changed, true)
  const run = detail.runs.at(-1)
  assert.equal(run.text, raw)
  assert.equal(run.modelText, '这个方案请继续')
  assert.equal(run.cleanup.removedChars, userMsg.cleanup.removedChars)
  await runner.enqueueMessage({ groupId: id, text: raw, override: { members: ['deepseek'] }, useRawText: true })
  await runner.waitIdle()
  assert.equal(prompts[1], raw)
  detail = store.getGroupDetail(id)
  const secondUser = detail.messages.filter(m => m.role === 'user').at(-1)
  assert.equal(secondUser.cleanup.enabled, false)
  assert.equal(secondUser.modelText, raw)
  store.updateGroup(id, { voiceCleanup: false })
  assert.equal(store.getGroupMeta(id).voiceCleanup, false)
  await runner.enqueueMessage({ groupId: id, text: raw, override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(prompts[2], raw)
  store.updateGroup(id, { voiceCleanup: true })
  const api = createGroupResource({ store, runner, server: { getPort: () => 18080, getProtocol: () => 'http:' } })
  const res = await api(new Request('http://127.0.0.1:18080/agy-panel/api/group/send', {
    method: 'POST', headers: { host: '127.0.0.1:18080', 'content-type': 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify({ group_id: id, text: '嗯，路由测试', override: { members: ['deepseek'] }, useRawText: true }),
  }))
  assert.equal(res.status, 200)
  await runner.waitIdle()
  assert.ok(prompts[3].endsWith('嗯，路由测试'))
  assert.equal(store.getGroupDetail(id).runs.at(-1).cleanup.enabled, false)
})
