import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanVoiceText, normalizeCleanupMeta, VOICE_CLEANUP_VERSION } from '../group-text-clean.js'

test('voice cleanup: removes only whitelisted sentence-initial fillers, tight stutters and extra spaces', () => {
  assert.equal(cleanVoiceText('嗯，好的，这是需求').modelText, '好的，这是需求')
  assert.equal(cleanVoiceText('呃、这个先做').modelText, '这个先做')
  assert.equal(cleanVoiceText('先做这个。嗯，再补测试').modelText, '先做这个。再补测试')
  assert.equal(cleanVoiceText('这个这个需求先做').modelText, '这个需求先做')
  assert.equal(cleanVoiceText('我们我们先对齐方案').modelText, '我们先对齐方案')
  assert.equal(cleanVoiceText('你好    世界').modelText, '你好 世界')
  assert.equal(cleanVoiceText('第一行   \n第二行\t\t内容').modelText, '第一行\n第二行 内容')
  // Filler repeated at a sentence start before comma.
  assert.equal(cleanVoiceText('嗯嗯，我知道了').modelText, '我知道了')
})

test('voice cleanup: leaves ambiguous words, negations, numbers, mentions, paths, quotes and code untouched', () => {
  const keep = [
    '那个，其实，就是这样做',
    '然后然后按顺序执行',
    '不要不要忘记保存',
    '不要删除这个这个',
    '不要删掉 `嗯，` 这个示例',
    '“嗯，好” 是引用',
    '"嗯，好的" 是英文引号',
    '路径 C:\\a\\嗯\\b 保留',
    '目录 /tmp/嗯/这个这个 保留',
    '请访问 https://example.com/a/嗯，b 不要改',
    '@DeepSeek 嗯，帮我看看', // mention protected; only the filler after it is removed -> see next assertion
  ]
  for (const s of keep.slice(0, 10)) {
    const res = cleanVoiceText(s)
    assert.equal(res.modelText, s, 'must remain unchanged: ' + s)
    assert.equal(res.changed, false, 'not changed: ' + s)
  }
  const mention = cleanVoiceText('@DeepSeek 嗯，帮我看看')
  assert.equal(mention.modelText, '@DeepSeek 帮我看看')
  assert.equal(mention.changed, true)
  // Number token stays intact next to removed filler / spaces.
  assert.equal(cleanVoiceText('请保留数字 3 个，嗯，谢谢').modelText, '请保留数字 3 个，谢谢')
  // Near a negation word ("不动") filler removal is skipped conservatively.
  assert.equal(cleanVoiceText('版本 v17.2，嗯，不动').modelText, '版本 v17.2，嗯，不动')
  assert.equal(cleanVoiceText('版本 v17.2，嗯，可以').modelText, '版本 v17.2，可以')
  // Code fences are fully protected, including filler-looking lines.
  const fenced = '看代码：\n```js\nconst a = "嗯，";\n```\n嗯，结束'
  const fencedOut = cleanVoiceText(fenced).modelText
  assert.ok(fencedOut.includes('const a = "嗯，";'))
  assert.ok(fencedOut.endsWith('结束'))
  assert.equal(fencedOut.startsWith('看代码：\n```js'), true)
})

test('voice cleanup: returns metadata, honors enabled=false, and is deterministic/idempotent', () => {
  const raw = '嗯，先做 A，再做 B'
  const a = cleanVoiceText(raw)
  const b = cleanVoiceText(raw)
  assert.deepEqual(a, b)
  assert.equal(a.changed, true)
  assert.equal(a.removedChars, raw.length - a.modelText.length)
  assert.equal(a.originalChars, raw.length)
  assert.equal(a.cleanedChars, a.modelText.length)
  assert.equal(a.version, VOICE_CLEANUP_VERSION)
  assert.equal(cleanVoiceText(a.modelText).changed, false, 'second pass is stable')
  const disabled = cleanVoiceText(raw, { enabled: false })
  assert.equal(disabled.modelText, raw)
  assert.equal(disabled.changed, false)
  assert.equal(disabled.removedChars, 0)
  assert.equal(cleanVoiceText('你好    世界').modelText, '你好 世界')
  assert.equal(cleanVoiceText('').changed, false)
  const meta = normalizeCleanupMeta({ enabled: true, changed: true, removedChars: 2, originalChars: 9, cleanedChars: 7, ignored: true })
  assert.deepEqual(meta, { enabled: true, changed: true, removedChars: 2, originalChars: 9, cleanedChars: 7, version: VOICE_CLEANUP_VERSION })
  assert.equal(normalizeCleanupMeta(null), null)
})
