import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONTEXT_LIMITS, TRUNCATED_MARKER, buildTurnCardsFromData, extractLocalSummary,
  extractLookupTerms, buildLayeredRecentContext, formatTurnCard,
} from '../group-context.js'

function makeTurnMessages(turns, opts = {}) {
  const messages = []
  const runs = []
  for (let i = 1; i <= turns; i++) {
    const runId = 'r-turn' + String(i).padStart(2, '0')
    const uid = 'm-user-' + i
    const long = opts.long === true
    messages.push({ id: uid, role: 'user', text: (i === turns ? '当前任务 ' : '') + ('需求 ' + i + '：请处理模块 group-runner.js 的边界。' + '补充说明'.repeat(long ? 100 : 2)), modelText: '需求 ' + i + '：请处理模块 group-runner.js 的边界。' })
    const dsText = '结论：第 ' + i + ' 轮完成，修改 group-runner.js。\n\n细节：' + ('这是很长的细节说明。'.repeat(long ? 180 : 8))
    const gmText = '结论：第 ' + i + ' 轮调研完成。\n- 建议保留 `DESIGN.md`\n- 风险：无'
    messages.push({ id: 'm-ds-' + i, role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划/架构/编码', channel: 'local', runId, text: dsText, status: 'done' })
    messages.push({ id: 'm-gm-' + i, role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研/设计', channel: 'agy', runId, text: gmText, status: 'done' })
    runs.push({
      id: runId, userMessageId: uid, text: '需求 ' + i, status: 'done', called: ['deepseek', 'gemini'], createdAt: i, finishedAt: i + 1,
      members: [
        { memberId: 'deepseek', channel: 'local', status: 'done' },
        { memberId: 'gemini', channel: 'agy', status: 'done' },
      ],
      synthesis: { status: 'none' },
    })
  }
  return { messages, runs }
}

test('turn cards: only finished runs, local summaries <=200, markdown stripped, paths/ids kept, failed/cancelled honest', () => {
  const { messages, runs } = makeTurnMessages(2, { long: true })
  // Add a running turn: it must not produce a card yet.
  runs.push({ id: 'r-running', userMessageId: 'mu-run', status: 'running', called: ['deepseek'], members: [{ memberId: 'deepseek', channel: 'local', status: 'running' }], synthesis: { status: 'none' } })
  const cards = buildTurnCardsFromData({ messages, runs })
  assert.equal(cards.length, 2)
  assert.deepEqual(cards.map(c => c.turnId), ['r-turn01', 'r-turn02'])
  for (const card of cards) {
    assert.equal(card.modelSummary, null)
    assert.equal(card.members.length, 2)
    for (const m of card.members) {
      assert.ok(m.localSummary.length <= CONTEXT_LIMITS.cardMemberSummaryChars, 'local summary capped at 200')
      assert.equal(m.localSummary.startsWith('#'), false, 'markdown heading stripped')
      assert.ok(m.textLength > m.localSummary.length)
      assert.ok(m.messageId)
    }
    const ds = card.members.find(m => m.memberId === 'deepseek')
    assert.ok(ds.localSummary.includes('group-runner.js'), 'path retained in local summary')
    assert.ok(ds.localSummary.includes('第') && ds.localSummary.includes('轮完成'))
    const gm = card.members.find(m => m.memberId === 'gemini')
    assert.ok(gm.localSummary.includes('建议保留') && gm.localSummary.includes('DESIGN.md'))
  }
  assert.equal(formatTurnCard(cards[1]).includes('回合 r-turn02'), true)

  // Failure/cancelled card keeps status, does not invent member text.
  const failed = buildTurnCardsFromData({
    messages: [{ id: 'u1', role: 'user', text: '任务', modelText: '任务' }],
    runs: [
      { id: 'r-failed', userMessageId: 'u1', status: 'failed', called: ['deepseek'], members: [{ memberId: 'deepseek', channel: 'local', status: 'failed', error: '私有堆栈/secret? 超时' }], synthesis: { status: 'none' } },
      { id: 'r-cancelled', userMessageId: 'u1', status: 'cancelled', called: ['deepseek'], members: [{ memberId: 'deepseek', channel: 'local', status: 'cancelled' }], synthesis: { status: 'none' } },
    ],
  })
  assert.equal(failed.length, 2)
  for (const c of failed) {
    assert.equal(c.members[0].localSummary, '')
    assert.equal(c.members[0].messageId, null)
    assert.equal(c.members[0].textLength, 0)
    assert.ok(['failed', 'cancelled'].includes(c.members[0].status))
    const block = formatTurnCard(c)
    assert.ok(block.includes('failed') || block.includes('cancelled'))
    assert.equal(block.includes('结论：'), false)
  }
  // Synthesis message is represented as synthesisRef, not as an ordinary member reply.
  const withSynth = buildTurnCardsFromData({
    messages: [
      { id: 'u2', role: 'user', text: '任务2', modelText: '任务2' },
      { id: 'd2', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', channel: 'local', text: '成员回答', runId: 'r2', status: 'done' },
      { id: 's2', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: 'DeepSeek·整合', channel: 'local', text: '整合后的结论', runId: 'r2', status: 'done' },
    ],
    runs: [{ id: 'r2', userMessageId: 'u2', status: 'done', called: ['deepseek'], members: [{ memberId: 'deepseek', channel: 'local', status: 'done' }], synthesis: { status: 'done', text: '整合后的结论' } }],
  })
  assert.equal(withSynth[0].members.length, 1)
  assert.equal(withSynth[0].members[0].localSummary, '成员回答')
  assert.equal(withSynth[0].synthesisRef.localSummary, '整合后的结论')
  assert.equal(withSynth[0].synthesisRef.messageId, 's2')
})

test('layered context: hot 1-2 turns originals (1000/msg, 3000 budget), older 6 cards (2000 budget), older omitted, no duplicate', () => {
  const { messages, runs } = makeTurnMessages(9, { long: true })
  const currentUser = { id: 'm-current', role: 'user', text: '当前任务：继续', modelText: '当前任务：继续' }
  messages.push(currentUser)
  const res = buildLayeredRecentContext({ messages, runs, excludeMessageId: 'm-current', currentRunId: null, taskText: '继续' })
  const tr = res.trace
  // Hot window: only the latest 2 completed turns.
  assert.deepEqual(tr.hot.turnIds, ['r-turn08', 'r-turn09'])
  assert.ok(tr.hot.messageIds.includes('m-user-9') && tr.hot.messageIds.includes('m-ds-9') && tr.hot.messageIds.includes('m-gm-9'))
  assert.ok(tr.hot.messageIds.includes('m-user-8') && !tr.hot.messageIds.includes('m-user-7'))
  assert.equal(tr.hot.messageIds.includes('m-current'), false, 'current user message is not duplicated in recent chat')
  assert.ok(tr.hot.truncatedMessageIds.length > 0, 'long replies clipped at 1000 with explicit marker')
  for (const id of tr.hot.truncatedMessageIds) {
    const msg = messages.find(m => m.id === id)
    assert.ok(msg.text.length > CONTEXT_LIMITS.hotMaxMessageChars)
  }
  const hotSection = res.text.split('【更早回合卡】')[0]
  assert.ok(hotSection.includes('【最近 1–2 轮原文】'))
  assert.ok(hotSection.includes(TRUNCATED_MARKER))
  assert.ok(hotSection.includes('m-user-9') === false) // no internal message ids leaked as separate lines unless original content had; check via content
  // L1: turns 3-8 are candidates, but the 2000-char independent budget drops
  // the oldest full-size card (r-turn02) as well as turns older than 8.
  assert.deepEqual(tr.cards.turnIds, ['r-turn03', 'r-turn04', 'r-turn05', 'r-turn06', 'r-turn07'])
  assert.equal(tr.cards.turnIds.includes('r-turn01'), false)
  assert.equal(tr.cards.omittedCount, 2)
  assert.ok(tr.cards.turnIds.includes('r-turn07'))
  assert.ok(res.text.includes('【更早回合卡】'))
  assert.ok(res.text.includes('回合 r-turn07'))
  assert.ok(res.text.includes('回合 r-turn01') === false)
  // Hot and card sections are disjoint in turn ids.
  for (const id of tr.hot.turnIds) assert.equal(tr.cards.turnIds.includes(id), false)
  // Independent budget caps: overall and each section bounded.
  assert.ok(tr.hot.chars <= CONTEXT_LIMITS.hotBudgetChars)
  assert.ok(tr.cards.chars <= CONTEXT_LIMITS.cardBudgetChars)
  assert.ok(tr.chars <= CONTEXT_LIMITS.hotBudgetChars + CONTEXT_LIMITS.cardBudgetChars + 120)
  // Hot message lines never exceed 1000-char clipped text (excluding "- speaker：" prefix).
  for (const line of hotSection.split('\n').slice(1)) {
    if (!line.startsWith('- ')) continue
    const idx = line.indexOf('：')
    assert.ok(line.length - idx - 1 <= CONTEXT_LIMITS.hotMaxMessageChars, 'each hot message text <= 1000 incl marker')
  }
})

test('layered context: explicit citations + local auto expansion bring originals without repeating hot text', () => {
  const { messages, runs } = makeTurnMessages(5, { long: false })
  // Make turn 1 content mention a unique path that the current task references.
  const old = messages.find(m => m.id === 'm-ds-1')
  old.text = '结论：修复 `src/old-module.js` 的空指针。\n细节：' + '旧细节'.repeat(40)
  const res = buildLayeredRecentContext({
    messages, runs, taskText: '继续修 src/old-module.js 并参考', currentRunId: null, quotedMessageIds: ['m-gm-3'],
  })
  const tr = res.trace
  assert.ok(res.text.includes('【引用原文】'))
  assert.ok(tr.expanded.some(e => e.messageId === 'm-gm-3' && e.reason === 'cited'))
  assert.ok(res.text.includes('引用原文｜Gemini｜消息 m-gm-3'))
  // Auto expansion should find the older path message (not hot).
  assert.ok(tr.expanded.some(e => e.messageId === 'm-ds-1' && e.reason === 'auto'), 'auto-expanded old path message')
  assert.ok(res.text.includes('自动展开原文片段｜DeepSeek｜消息 m-ds-1'))
  assert.ok(res.text.includes('src/old-module.js'))
  // A hot message cited explicitly is moved to quotes instead of duplicated in hot text.
  const citedHot = buildLayeredRecentContext({ messages, runs, taskText: '继续', quotedMessageIds: ['m-ds-5'] })
  assert.equal(citedHot.trace.hot.messageIds.includes('m-ds-5'), false)
  assert.ok(citedHot.trace.expanded.some(e => e.messageId === 'm-ds-5' && e.reason === 'cited'))
  // Budget and max auto count.
  assert.ok(tr.expanded.filter(e => e.reason === 'auto').length <= CONTEXT_LIMITS.autoExpandMaxMessages)
  const quoteSection = res.text.split('【引用原文】')[1] || ''
  assert.ok(quoteSection.length <= CONTEXT_LIMITS.quoteBudgetChars + 120)
})

test('layered context: same-round isolation, legacy fallback, lookup terms and summary extraction', () => {
  const { messages, runs } = makeTurnMessages(2)
  // Current run has a partial member message; it must not enter its own context.
  const currentRun = { id: 'r-current', userMessageId: 'm-current', status: 'running', called: ['deepseek'], members: [{ memberId: 'deepseek', channel: 'local', status: 'done' }] }
  messages.push({ id: 'm-current', role: 'user', text: '当前', modelText: '当前' })
  messages.push({ id: 'm-current-ds', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', channel: 'local', runId: 'r-current', text: '本轮另一个成员看不到的我自己的输出', status: 'done' })
  const res = buildLayeredRecentContext({ messages, runs: runs.concat([currentRun]), currentRunId: 'r-current', excludeMessageId: 'm-current', taskText: '当前' })
  assert.equal(res.text.includes('本轮另一个成员看不到的我自己的输出'), false)
  assert.equal(res.trace.hot.turnIds.includes('r-current'), false)

  // Legacy room with no runs: recent messages still become hot originals.
  const legacy = buildLayeredRecentContext({
    messages: [{ id: 'a', role: 'user', text: '旧消息一' }, { id: 'b', role: 'member', memberId: 'deepseek', roleName: '规划', text: '旧回复二' }],
    runs: [], taskText: '',
  })
  assert.ok(legacy.text.includes('旧消息一') && legacy.text.includes('旧回复二'))
  assert.equal(legacy.trace.hot.turnIds.length, 0)

  assert.deepEqual(extractLookupTerms('看 src/a/b.js 和 ERR_42 及 `mySymbol`，再问 DeepSeek'), ['src/a/b.js', 'mySymbol', 'ERR_42'])
  // P1: ordinary capitalized words / member names / @mentions are not lookup identifiers.
  assert.deepEqual(extractLookupTerms('@Gemini 审核 Phase A 的完成情况，参考 DeepSeek、Gemini、OpenAI 和 OK', ['DeepSeek', 'Gemini']), [])
  assert.deepEqual(extractLookupTerms('@all 请检查 contextTrace 和 foo.js 以及 ERR_CHECK，别管 Phase 与 Gemini'), ['contextTrace', 'ERR_CHECK', 'foo.js'])
  assert.deepEqual(extractLookupTerms('普通中文任务，没有标识'), [])
  assert.equal(extractLocalSummary('', 200).summary, '')
  assert.ok(extractLocalSummary('## 结论\n**先做 A**，再改 `a.js`', 200).summary.includes('先做 A'))
  assert.equal(extractLocalSummary('长'.repeat(500), 200).summary.length, 200)
})

test('P1 regression: long explicit citation is included in full and ordinary names do not trigger auto-expansion', () => {
  const messages = [
    { id: 'u-a', role: 'user', text: '第一轮需求', modelText: '第一轮需求' },
    { id: 'm-a', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', text: '第一轮回复', runId: 'r-a', status: 'done' },
    { id: 'u-b', role: 'user', text: '第二轮需求', modelText: '第二轮需求' },
    { id: 'm-b', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研', text: '第二轮回复 ' + '无关历史内容。'.repeat(20), runId: 'r-b', status: 'done' },
    { id: 'u-c', role: 'user', text: '第三轮需求', modelText: '第三轮需求' },
    { id: 'm-c', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', text: '第三轮回复', runId: 'r-c', status: 'done' },
    { id: 'u-d', role: 'user', text: '第四轮需求', modelText: '第四轮需求' },
    { id: 'm-d', role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', roleName: '规划', text: '第四轮回复', runId: 'r-d', status: 'done' },
  ]
  const runs = ['a', 'b', 'c', 'd'].map((x, i) => ({
    id: 'r-' + x, userMessageId: 'u-' + x, text: '需求', status: 'done', called: [i === 1 ? 'gemini' : 'deepseek'], createdAt: i, finishedAt: i + 1,
    members: [{ memberId: i === 1 ? 'gemini' : 'deepseek', channel: i === 1 ? 'agy' : 'local', status: 'done' }],
    synthesis: { status: 'none' },
  }))
  // The cited message is 2349 chars (same length as the real audit message); it must arrive whole.
  const longText = '审核结论：' + '甲'.repeat(2340) + '。结束。'
  assert.equal(longText.length, 2349)
  messages.push({ id: 'u-audit', role: 'user', text: '请审阅', modelText: '请审阅' })
  messages.push({ id: 'm-audit', role: 'member', memberId: 'gemini', displayName: 'Gemini', roleName: '调研', text: longText, runId: 'r-audit', status: 'done' })
  runs.push({ id: 'r-audit', userMessageId: 'u-audit', text: '请审阅', status: 'done', called: ['gemini'], createdAt: 5, finishedAt: 6, members: [{ memberId: 'gemini', channel: 'agy', status: 'done' }], synthesis: { status: 'none' } })
  const res = buildLayeredRecentContext({
    messages, runs, taskText: '@Gemini 审核 Phase A 的完成情况，参考 DeepSeek 和 Gemini', memberNames: ['DeepSeek', 'Gemini'], quotedMessageIds: ['m-audit'],
  })
  const cited = res.trace.expanded.filter(e => e.reason === 'cited')
  assert.equal(cited.length, 1)
  assert.equal(cited[0].messageId, 'm-audit')
  assert.equal(cited[0].originalLength, 2349)
  assert.equal(cited[0].truncated, undefined, '2349-char explicit citation fits and is not truncated')
  assert.equal(res.trace.expanded.some(e => e.reason === 'auto'), false, 'ordinary names/words no longer auto-expand unrelated history')
  const quote = res.text.split('【引用原文】')[1] || ''
  assert.ok(quote.includes(longText), 'full cited original is present verbatim')
  assert.ok(!quote.includes('无关历史内容'), 'unrelated history is not auto-expanded')
})
