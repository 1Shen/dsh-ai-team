// v20 Phase 2 backend: read-only DM progress projection (DeepSeek / Gemini /
// intranet), GET /agy-panel/api/group/dm-progress with 3s TTL cache, partial
// degradation, cross-member [群聊同步] DM reflow, and GROUP_HANDOFF example.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'

import { createGroupStore } from '../group-store.js'
import { createGroupRunner, parseGroupHandoffTail } from '../group-runner.js'
import { createGroupResource, GROUP_WRITE_PATHS } from '../group-routes.js'
import { apply } from '../index.js'
import {
  createDmProgressService,
  buildDmProgressResponse,
  extractDeepSeekDmTurns,
  extractGeminiDmTurns,
  extractIntranetDmTurns,
  computeDmProgressSinceMs,
  collectGroupTurnExclusions,
  resolveDmEmployeeIdentity,
  clipProgressText,
  DM_PROGRESS_TTL_MS,
  DM_PROGRESS_SUMMARY_MAX_CHARS,
  DM_PROGRESS_USER_MAX_CHARS,
  DM_PROGRESS_REPLY_MAX_CHARS,
  DM_PROGRESS_MAX_TURNS,
} from '../group-dm-progress.js'

function makeTempDir(prefix = 'dsh-v20-p2-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

const iso = (ms) => new Date(ms).toISOString()

function ev(type, seq, time, data = {}) {
  return { type: 'event', event: { type, seq, time, data } }
}

function turnStart(seq, time, turn) {
  return ev('turn/start', seq, time, { turn })
}

function turnEnd(seq, time, turn, kind = 'completed') {
  return ev('turn/end', seq, time, { turn, reason: { kind } })
}

function userMsg(seq, time, rpcId, text) {
  return ev('user/message', seq, time, {
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'user', ...(rpcId ? { rpcId } : {}) },
  })
}

function assistantMsg(seq, time, text, blocks = null) {
  const content = Array.isArray(blocks)
    ? blocks
    : (text ? [{ type: 'text', text }] : [])
  return ev('assistant/message', seq, time, { message: { role: 'assistant', content } })
}

function makeDsCompletedTurn({ turn, userAt, endAt, user = '问题', reply = '结论', rpcId = 'dm-msg' }) {
  const base = turn * 10
  return [
    turnStart(base + 1, userAt - 20, turn),
    userMsg(base + 2, userAt, rpcId, user),
    assistantMsg(base + 3, endAt - 10, reply),
    turnEnd(base + 4, endAt, turn, 'completed'),
  ]
}

function dmTurnRecords({ userAt, endAt, user = '私聊问题', reply = '私聊结论', rpcId = 'dm-msg' }) {
  return [
    turnStart(1, userAt - 20, 1),
    userMsg(2, userAt, rpcId, user),
    assistantMsg(3, endAt - 10, reply),
    turnEnd(4, endAt, 1, 'completed'),
  ]
}

function makeReq(method, urlPath, { headers = {}, port = 18080 } = {}) {
  const map = new Map()
  const merged = { host: `127.0.0.1:${port}`, ...headers }
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== null) map.set(k.toLowerCase(), String(v))
  }
  return {
    method,
    url: `http://${map.get('host')}${urlPath}`,
    headers: { get(name) { const v = map.get(String(name).toLowerCase()); return v === undefined ? null : v } },
    async text() { return '' },
  }
}

// ---------------------------------------------------------------------------
// 1. Extraction rules per source
// ---------------------------------------------------------------------------

test('DeepSeek extraction: excludes ec-grp: turns, only completed + non-empty text + finishedAt > sinceMs, last text wins, running flag', () => {
  const sinceMs = 3000
  const records = [
    // group-initiated turn -> excluded by source.rpcId prefix
    turnStart(1, 500, 1),
    userMsg(2, 510, 'ec-grp:r1:deepseek', '群聊问题'),
    assistantMsg(3, 600, '群聊回复'),
    turnEnd(4, 1000, 1, 'completed'),
    // DM turn finished before/at the window boundary -> excluded
    turnStart(5, 1900, 2),
    userMsg(6, 1910, 'dm-old', '旧私聊问题'),
    assistantMsg(7, 2000, '旧私聊回答'),
    turnEnd(8, 2500, 2, 'completed'),
    // DM turn inside window: reasoning/tool blocks ignored, last non-empty text wins
    turnStart(9, 3100, 3),
    userMsg(10, 3110, 'dm-new', '帮我看下这个报错'),
    assistantMsg(11, 3200, '我先检查一下日志'),
    assistantMsg(12, 3300, '', [
      { type: 'reasoning', text: '思考内容不该出现' },
      { type: 'tool-call', toolCallId: 'tc1', toolName: 'read', args: {} },
      { type: 'text', text: '根因是……' },
    ]),
    turnEnd(13, 4000, 3, 'completed'),
    // non-completed end reasons -> excluded
    turnStart(14, 4050, 4),
    userMsg(15, 4051, 'dm-abort', '会被停止'),
    assistantMsg(16, 4100, '半截'),
    turnEnd(17, 4150, 4, 'aborted'),
    turnStart(18, 4200, 5),
    userMsg(19, 4201, 'dm-err', '会失败'),
    assistantMsg(20, 4250, '错误前的'),
    turnEnd(21, 4300, 5, 'error'),
    turnStart(22, 4350, 6),
    userMsg(23, 4351, 'dm-blocked', '会被阻断'),
    assistantMsg(24, 4400, '阻断前'),
    turnEnd(25, 4450, 6, 'blocked'),
    // completed but only reasoning (no text block) -> excluded
    turnStart(26, 4500, 7),
    userMsg(27, 4501, 'dm-empty', '只有思考'),
    assistantMsg(28, 4550, '', [{ type: 'reasoning', text: '只有思考' }]),
    turnEnd(29, 4560, 7, 'completed'),
    // runtime-context is not a human prompt; a turn without human input is ignored
    turnStart(30, 4570, 8),
    ev('user/message', 31, 4575, { role: 'user', content: [{ type: 'text', text: '运行时提醒' }], source: { kind: 'runtime-context' } }),
    assistantMsg(32, 4580, '自动回复'),
    turnEnd(33, 4590, 8, 'completed'),
    // newest open DM turn -> running
    turnStart(34, 4600, 9),
    userMsg(35, 4610, 'dm-running', '还在跑'),
  ]
  const res = extractDeepSeekDmTurns(records, { sinceMs })
  assert.equal(res.running, true)
  assert.equal(res.turns.length, 1)
  assert.deepEqual(res.turns[0], {
    id: 'deepseek-3',
    userText: '帮我看下这个报错',
    replyText: '根因是……',
    finishedAt: 4000,
  })

  // A newest open GROUP turn never lights up the DM running flag.
  const openGroup = [
    turnStart(1, 500, 1), userMsg(2, 510, 'ec-grp:r2:deepseek', '群聊在跑'), assistantMsg(3, 520, '半截'),
  ]
  assert.deepEqual(extractDeepSeekDmTurns(openGroup), { turns: [], running: false })

  // Strict boundary: finishedAt === sinceMs is excluded.
  const boundary = dmTurnRecords({ userAt: 4900, endAt: 5000 })
  assert.equal(extractDeepSeekDmTurns(boundary, { sinceMs: 5000 }).turns.length, 0)
  assert.equal(extractDeepSeekDmTurns(boundary, { sinceMs: 4999 }).turns.length, 1)
})

test('Gemini extraction: excludes room turnIds (members + synthesis) and group prompt prefixes; completed/non-empty/window only', () => {
  const excludedTurnIds = new Set(['turn-g-id', 'turn-g-syn'])
  const turns = [
    // excluded because the room run recorded this turnId, even if the prompt looked private
    { turn_id: 'turn-g-id', status: 'completed', user_text: '被预算截断的群聊提示词', response: '群聊回复', finished_at: iso(9000) },
    { turn_id: 'turn-g-syn', status: 'completed', user_text: '整合请求', response: '整合回复', finished_at: iso(9001) },
    // fallback prefix exclusions
    { turn_id: 'turn-p1', status: 'completed', user_text: '[群聊设定 · 群] 分工：x', response: 'x', finished_at: iso(9002) },
    { turn_id: 'turn-p2', status: 'completed', user_text: '[群聊同步]\r\n- DeepSeek：x', response: 'x', finished_at: iso(9003) },
    { turn_id: 'turn-p3', status: 'completed', user_text: '[群聊整合] 汇总', response: 'x', finished_at: iso(9004) },
    // group running turn must not set running
    { turn_id: 'turn-p4', status: 'running', user_text: '[群聊设定 · 群] x', response: '', finished_at: null },
    // included DM turn
    { turn_id: 'turn-dm-1', status: 'completed', user_text: '帮我写个文案', response: '文案如下……', finished_at: iso(6000) },
    // window / status / empty filters
    { turn_id: 'turn-dm-old', status: 'completed', user_text: '旧问题', response: '旧回答', finished_at: iso(4000) },
    { turn_id: 'turn-dm-empty', status: 'completed', user_text: '空回复', response: '   ', finished_at: iso(6100) },
    { turn_id: 'turn-dm-failed', status: 'failed', user_text: '失败', response: '错误内容', finished_at: iso(6200) },
    { turn_id: 'turn-dm-cancelled', status: 'cancelled', user_text: '取消', response: '半截', finished_at: iso(6300) },
    { turn_id: 'turn-dm-running', status: 'running', user_text: '现在的问题', response: '', finished_at: null },
  ]
  const res = extractGeminiDmTurns(turns, { sinceMs: 5000, excludedTurnIds })
  assert.equal(res.running, true)
  assert.deepEqual(res.turns, [{ id: 'turn-dm-1', userText: '帮我写个文案', replyText: '文案如下……', finishedAt: Date.parse(iso(6000)) }])

  // Only a running group turn -> running stays false.
  const onlyGroupRunning = extractGeminiDmTurns([
    { turn_id: 'turn-g-run', status: 'running', user_text: '[群聊同步]\n- x', response: '' },
  ], { sinceMs: 0, excludedTurnIds })
  assert.deepEqual(onlyGroupRunning, { turns: [], running: false })
})

test('Intranet extraction: excludes group remoteRequestIds, task/completed/non-empty/window only, active states set running', () => {
  const excludedRequestIds = new Set(['r-grp-1', 'r-grp-running'])
  const tasks = [
    { id: 'r-grp-1', type: 'task', state: 'completed', user_text: '群聊内网任务', result: '群聊内网结论', finished_at: iso(9000) },
    { id: 'r-grp-running', type: 'task', state: 'running', user_text: '群聊在跑', result: '', finished_at: null },
    { id: 'r-dm-1', type: 'task', state: 'completed', user_text: '查一下内网端口', result: '端口正常', finished_at: iso(6000) },
    { id: 'r-dm-old', type: 'task', state: 'completed', user_text: '旧任务', result: '旧结论', finished_at: iso(4000) },
    { id: 'r-pull-1', type: 'pull', state: 'completed', user_text: 'x', result: 'y', finished_at: iso(6100) },
    { id: 'r-dm-failed', type: 'task', state: 'failed', user_text: '失败', result: '错误', finished_at: iso(6200) },
    { id: 'r-dm-empty', type: 'task', state: 'completed', user_text: '空', result: '   ', finished_at: iso(6300) },
    { id: 'r-dm-noresult', type: 'task', state: 'completed', user_text: '无结果', finished_at: iso(6400) },
    { id: 'r-dm-running', type: 'task', state: 'running', user_text: '在跑', result: '', finished_at: null },
  ]
  const res = extractIntranetDmTurns(tasks, { sinceMs: 5000, excludedRequestIds })
  assert.equal(res.running, true)
  assert.deepEqual(res.turns, [{ id: 'r-dm-1', userText: '查一下内网端口', replyText: '端口正常', finishedAt: Date.parse(iso(6000)) }])

  const onlyGroupRunning = extractIntranetDmTurns(tasks, { sinceMs: 5000, excludedRequestIds: new Set(['r-grp-1', 'r-grp-running', 'r-dm-running']) })
  assert.equal(onlyGroupRunning.running, false, 'excluded group running tasks and no DM running task')
  assert.equal(onlyGroupRunning.turns.length, 1, 'still returns the completed DM task r-dm-1')
  assert.equal(onlyGroupRunning.turns[0].id, 'r-dm-1')
})

// ---------------------------------------------------------------------------
// 2. Window boundary, exclusions, identity, truncation
// ---------------------------------------------------------------------------

test('sinceMs boundary = max(latest group message createdAt, latest finished run finishedAt); active runs ignored', () => {
  assert.equal(computeDmProgressSinceMs({ messages: [], runs: [] }), 0)
  assert.equal(computeDmProgressSinceMs({}), 0)
  const room = {
    messages: [{ createdAt: 1000 }, { createdAt: 5000 }, { createdAt: 3000 }],
    runs: [
      { status: 'done', finishedAt: 7000 },
      { status: 'partial', finishedAt: 6500 },
      { status: 'failed', finishedAt: 6200 },
      { status: 'cancelled', finishedAt: 6100 },
      { status: 'running', finishedAt: 99999 },
      { status: 'queued', finishedAt: 99999 },
      { status: 'waiting_handoff', finishedAt: 99999 },
      { status: 'done', finishedAt: 8000 },
    ],
  }
  assert.equal(computeDmProgressSinceMs(room), 8000)
  // Message newer than every finished run wins.
  assert.equal(computeDmProgressSinceMs({ messages: [{ createdAt: 9000 }], runs: [{ status: 'done', finishedAt: 8000 }] }), 9000)
})

test('group turn exclusions collect members[].turnId / remoteRequestId and synthesis.turnId / remoteRequestId across runs', () => {
  const { geminiTurnIds, intranetRequestIds } = collectGroupTurnExclusions([
    { members: [{ memberId: 'gemini', turnId: 'tg-1' }, { memberId: 'deepseek', remoteRequestId: 'ri-1' }, null], synthesis: { turnId: 'tg-s1', remoteRequestId: 'ri-s1' } },
    { members: [{ turnId: '', remoteRequestId: '' }, { turnId: 'tg-2' }], synthesis: { turnId: 'tg-s2' } },
  ])
  assert.deepEqual([...geminiTurnIds].sort(), ['tg-1', 'tg-2', 'tg-s1', 'tg-s2'])
  assert.deepEqual([...intranetRequestIds].sort(), ['ri-1', 'ri-s1'])
})

test('employee identity: prefers room member id/displayName, falls back to defaults', () => {
  const defaults = [
    { id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek', defaultChannel: 'local', supportedChannels: ['local', 'intranet'] },
    { id: 'gemini', provider: 'gemini', displayName: 'Gemini', defaultChannel: 'agy', supportedChannels: ['agy'] },
  ]
  assert.deepEqual(resolveDmEmployeeIdentity({ members: defaults }, 'deepseek'), { employee: 'deepseek', memberId: 'deepseek', displayName: 'DeepSeek' })
  assert.deepEqual(resolveDmEmployeeIdentity({ members: defaults }, 'gemini'), { employee: 'gemini', memberId: 'gemini', displayName: 'Gemini' })
  assert.deepEqual(resolveDmEmployeeIdentity({ members: defaults }, 'intranet'), { employee: 'intranet', memberId: 'intranet', displayName: '出差 DS' })
  assert.deepEqual(resolveDmEmployeeIdentity(null, 'deepseek'), { employee: 'deepseek', memberId: 'deepseek', displayName: 'DeepSeek' })
  assert.deepEqual(resolveDmEmployeeIdentity(null, 'gemini'), { employee: 'gemini', memberId: 'gemini', displayName: 'Gemini' })
  assert.deepEqual(resolveDmEmployeeIdentity(null, 'intranet'), { employee: 'intranet', memberId: 'intranet', displayName: '出差 DS' })

  const custom = [
    { id: 'ds-custom', provider: 'deepseek', displayName: '深度求索', defaultChannel: 'local' },
    { id: 'gem-custom', provider: 'gemini', displayName: '双子', defaultChannel: 'agy' },
    { id: 'intra-1', provider: 'deepseek', displayName: '内网执行者', defaultChannel: 'intranet' },
  ]
  assert.deepEqual(resolveDmEmployeeIdentity({ members: custom }, 'deepseek'), { employee: 'deepseek', memberId: 'ds-custom', displayName: '深度求索' })
  assert.deepEqual(resolveDmEmployeeIdentity({ members: custom }, 'gemini'), { employee: 'gemini', memberId: 'gem-custom', displayName: '双子' })
  assert.deepEqual(resolveDmEmployeeIdentity({ members: custom }, 'intranet'), { employee: 'intranet', memberId: 'intra-1', displayName: '内网执行者' })

  const nameless = [{ id: 'gem-x', provider: 'gemini', displayName: '' }]
  assert.deepEqual(resolveDmEmployeeIdentity({ members: nameless }, 'gemini'), { employee: 'gemini', memberId: 'gem-x', displayName: 'Gemini' })
})

test('summary/turn truncation: whitespace collapsed, latestSummary <= 300, userText <= 120, replyText <= 600, max 5 turns, turnCount uncapped', () => {
  assert.equal(clipProgressText('  最新   结论\n\n下一步 \t继续  ', 300), '最新 结论 下一步 继续')
  assert.equal(clipProgressText('长'.repeat(400), 300).length, 300)
  assert.equal(clipProgressText('长'.repeat(400), 300).endsWith('…'), true)
  assert.equal(clipProgressText('短文本', 300), '短文本')

  const sources = {}
  const turns = []
  for (let i = 1; i <= 7; i++) {
    turns.push({
      id: `ds-${i}`,
      userText: `第${i}问 ` + '问'.repeat(200),
      replyText: i === 7
        ? '  最新   结论\n\n下一步  ' + '长'.repeat(700)
        : `第${i}答 ` + '答'.repeat(800),
      finishedAt: 1000 + i * 100,
    })
  }
  sources.deepseek = { turns, running: true }
  // Unsorted input must still yield ascending turns and latest = max finishedAt.
  sources.deepseek.turns = [turns[4], turns[0], turns[6], turns[2], turns[1], turns[5], turns[3]]
  const res = buildDmProgressResponse({
    group: { members: [{ id: 'deepseek', provider: 'deepseek', displayName: 'DeepSeek' }] },
    groupId: 'g-1',
    anchorSessionId: 'S-1',
    sinceMs: 1234,
    partial: false,
    generatedAt: iso(999999),
    sources,
  })
  assert.equal(res.ok, true)
  assert.equal(res.sinceMs, 1234)
  assert.equal(res.partial, false)
  assert.equal(res.generated_at, iso(999999))
  assert.equal(res.items.length, 1)
  const item = res.items[0]
  assert.equal(item.employee, 'deepseek')
  assert.equal(item.memberId, 'deepseek')
  assert.equal(item.displayName, 'DeepSeek')
  assert.equal(item.turnCount, 7)
  assert.equal(item.latestAt, 1700)
  assert.equal(item.latestSummary.length, DM_PROGRESS_SUMMARY_MAX_CHARS)
  assert.equal(item.latestSummary, clipProgressText(turns[6].replyText, 300))
  assert.equal(item.latestSummary.endsWith('…'), true)
  assert.equal(/[\r\n\t]| {2,}/.test(item.latestSummary), false)
  assert.equal(item.running, true)
  assert.equal(item.turns.length, DM_PROGRESS_MAX_TURNS)
  assert.deepEqual(item.turns.map(t => t.id), ['ds-3', 'ds-4', 'ds-5', 'ds-6', 'ds-7'])
  assert.deepEqual(item.turns.map(t => t.finishedAt), [1300, 1400, 1500, 1600, 1700])
  for (const t of item.turns) {
    assert.equal(t.userText.length <= DM_PROGRESS_USER_MAX_CHARS, true)
    assert.equal(t.replyText.length <= DM_PROGRESS_REPLY_MAX_CHARS, true)
    assert.equal(/[\r\n\t]/.test(t.userText + t.replyText), false)
  }
  assert.equal(item.turns[4].userText.endsWith('…'), true)
  assert.equal(item.turns[4].replyText.endsWith('…'), true)
  // running is only a hint; it never counts as a turn or changes latestSummary.
  sources.deepseek = { turns: [], running: true }
  const empty = buildDmProgressResponse({ group: null, groupId: 'g-1', anchorSessionId: 'S-1', sources, generatedAt: iso(1) })
  assert.deepEqual(empty.items, [])
  assert.equal(empty.partial, false)
})

// ---------------------------------------------------------------------------
// 3. Service: three sources, ordering, identity, partial/timeout, TTL cache
// ---------------------------------------------------------------------------

test('dm-progress service: three sources projected with window boundary, exclusions, identity, ordering and 3s TTL', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = Date.parse('2026-12-21T10:00:00.000Z')
  const store = createGroupStore(path.join(dir, 'ec'), { now: () => clock })
  const g = store.createGroup({ name: '投影群', anchorSessionId: 'S-proj', cwd: dir })
  store.appendMessage(g.id, { role: 'user', text: '群聊新消息', createdAt: 5000 })
  store.addRun(g.id, {
    id: 'run-prev',
    status: 'done',
    finishedAt: 9000,
    members: [{ memberId: 'gemini', turnId: 'turn-grp-gem' }, { memberId: 'deepseek', remoteRequestId: 'r-grp-intra' }],
    synthesis: { status: 'done', turnId: 'turn-grp-syn', finishedAt: 9100 },
  })

  const dsRecords = [
    // group turn (ec-grp) -> excluded
    turnStart(1, 9100, 1), userMsg(2, 9110, 'ec-grp:r-prev:deepseek', '群聊问题'), assistantMsg(3, 9200, '群聊回复'), turnEnd(4, 9300, 1, 'completed'),
    // DM turn inside window
    turnStart(5, 9300, 2), userMsg(6, 9320, 'dm-1', '私聊问题一'), assistantMsg(7, 9400, '私聊结论一'), turnEnd(8, 9500, 2, 'completed'),
  ]
  const geminiSnap = {
    turns: [
      { turn_id: 'turn-grp-gem', status: 'completed', user_text: '私聊样式但 turnId 命中群聊记录', response: '群聊成员回复', finished_at: iso(9200) },
      { turn_id: 'turn-grp-syn', status: 'completed', user_text: '群聊整合', response: '整合回复', finished_at: iso(9300) },
      { turn_id: 'turn-dm-gem', status: 'completed', user_text: '双子私聊问题', response: '双子私聊结论', finished_at: iso(9600) },
      { turn_id: 'turn-dm-gem-old', status: 'completed', user_text: '旧问题', response: '旧回答', finished_at: iso(1000) },
    ],
  }
  const relayJson = {
    ok: true,
    tasks: [
      { id: 'r-grp-intra', type: 'task', state: 'completed', user_text: '群聊内网任务', result: '群聊内网结论', finished_at: iso(9300) },
      { id: 'r-dm-intra', type: 'task', state: 'completed', user_text: '内网私聊问题', result: '内网私聊结论', finished_at: iso(9800) },
    ],
  }
  const calls = { ds: [], gem: [], fetch: [] }
  const service = createDmProgressService({
    store,
    now: () => clock,
    getDeepSeekEvents: async (sid) => { calls.ds.push(sid); return dsRecords },
    getGeminiSnapshot: (sid) => { calls.gem.push(sid); return geminiSnap },
    getLoopbackOrigin: () => 'http://127.0.0.1:55415',
    fetchImpl: async (url, init) => {
      calls.fetch.push({ url, init })
      return { ok: true, status: 200, json: async () => relayJson }
    },
  })

  const first = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj' })
  assert.equal(first.ok, true)
  assert.equal(first.groupId, g.id)
  assert.equal(first.anchorSessionId, 'S-proj')
  assert.equal(first.sinceMs, 9000, 'max(message 5000, finished run 9000)')
  assert.equal(first.partial, false)
  assert.equal(first.generated_at, iso(clock))
  assert.deepEqual(first.items.map(it => it.employee), ['deepseek', 'gemini', 'intranet'], 'ascending latestAt')
  assert.deepEqual(first.items.map(it => it.latestAt), [9500, 9600, 9800])
  assert.deepEqual(first.items.map(it => it.turnCount), [1, 1, 1])
  assert.deepEqual(first.items.map(it => it.memberId), ['deepseek', 'gemini', 'intranet'])
  assert.deepEqual(first.items.map(it => it.displayName), ['DeepSeek', 'Gemini', '出差 DS'])
  assert.equal(first.items[0].latestSummary, '私聊结论一')
  assert.equal(first.items[0].running, false)
  assert.deepEqual(first.items[0].turns, [{ id: 'deepseek-2', userText: '私聊问题一', replyText: '私聊结论一', finishedAt: 9500 }])
  assert.equal(first.items[1].latestSummary, '双子私聊结论')
  assert.deepEqual(first.items[1].turns[0], { id: 'turn-dm-gem', userText: '双子私聊问题', replyText: '双子私聊结论', finishedAt: Date.parse(iso(9600)) })
  assert.equal(first.items[2].latestSummary, '内网私聊结论')
  assert.deepEqual(first.items[2].turns[0], { id: 'r-dm-intra', userText: '内网私聊问题', replyText: '内网私聊结论', finishedAt: Date.parse(iso(9800)) })

  // Exact read-only source calls.
  assert.deepEqual(calls.ds, ['S-proj'])
  assert.deepEqual(calls.gem, ['S-proj'])
  assert.equal(calls.fetch.length, 1)
  assert.equal(calls.fetch[0].url, 'http://127.0.0.1:55415/dsh-relay/api/snapshot?dsh_session_id=S-proj')
  assert.equal(calls.fetch[0].init.method, 'GET')
  assert.equal(calls.fetch[0].init.cache, 'no-store')
  assert.equal(calls.fetch[0].init.headers.accept, 'application/json')
  assert.ok(calls.fetch[0].init.signal, 'intranet loopback fetch is abortable for its timeout')

  // 3000ms TTL: second call inside the window is served from memory (no source calls, same generated_at).
  clock += 1000
  const cached = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj' })
  assert.equal(cached, first, 'same cached response object')
  assert.equal(calls.ds.length, 1)
  assert.equal(calls.gem.length, 1)
  assert.equal(calls.fetch.length, 1)
  clock += DM_PROGRESS_TTL_MS - 1001
  await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj' })
  assert.equal(calls.ds.length, 1, 'still cached before 3000ms elapsed')
  // Cross the TTL -> recompute.
  clock += 2
  const refreshedByTtl = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj' })
  assert.equal(calls.ds.length, 2)
  assert.equal(calls.gem.length, 2)
  assert.equal(calls.fetch.length, 2)
  assert.equal(refreshedByTtl.generated_at, iso(clock))
  // refresh=1 bypasses the cache even inside the TTL and updates it.
  const forced = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj', refresh: true })
  assert.equal(calls.ds.length, 3)
  assert.equal(forced.generated_at, iso(clock))
  await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-proj' })
  assert.equal(calls.ds.length, 3, 'refresh result is cached for the next plain GET')
  // Cache key includes anchorSessionId.
  const otherAnchor = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-other' })
  assert.equal(otherAnchor.anchorSessionId, 'S-other')
  assert.equal(calls.ds.length, 4)
  assert.equal(calls.ds[3], 'S-other')
  // useCache:false injection projection never touches the cache.
  const inject = await service.project({ groupId: g.id, anchorSessionId: 'S-proj', sinceMs: 0, refresh: true, useCache: false, timeoutMs: 1500 })
  assert.equal(inject.sinceMs, 0)
  assert.equal(calls.ds.length, 5)
  assert.equal(await service.project({ groupId: g.id, anchorSessionId: 'S-proj', useCache: false, timeoutMs: 1500 }).then(r => r.sinceMs), 9000)
})

test('dm-progress service: partial degradation on failure/timeout, never throws, other sources still returned', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = 2_000_000
  const store = createGroupStore(path.join(dir, 'ec'), { now: () => clock })
  const g = store.createGroup({ name: '降级群', anchorSessionId: 'S-deg', cwd: dir })
  const dsRecords = dmTurnRecords({ userAt: 1900, endAt: 2000, user: 'DeepSeek 私聊问题', reply: 'DeepSeek 私聊结论' })
  const gemSnap = { turns: [{ turn_id: 'turn-dm', status: 'completed', user_text: 'Gemini 私聊问题', response: 'Gemini 私聊结论', finished_at: iso(2100) }] }
  const relayJson = { ok: true, tasks: [{ id: 'r-dm', type: 'task', state: 'completed', user_text: '内网私聊问题', result: '内网私聊结论', finished_at: iso(2200) }] }

  // 1) Gemini throws -> partial:true, DeepSeek + intranet still present.
  {
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: async () => dsRecords,
      getGeminiSnapshot: () => { throw new Error('bridge broken') },
      getLoopbackOrigin: () => 'http://127.0.0.1:1',
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => relayJson }),
    })
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg', refresh: true })
    assert.equal(res.ok, true)
    assert.equal(res.partial, true)
    assert.deepEqual(res.items.map(i => i.employee), ['deepseek', 'intranet'])
    assert.equal(res.items[0].latestSummary, 'DeepSeek 私聊结论')
    assert.equal(res.items[1].latestSummary, '内网私聊结论')
  }

  // 2) DeepSeek hangs -> its per-source timeout marks partial, Gemini + intranet still returned promptly.
  {
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: () => new Promise(() => {}),
      getGeminiSnapshot: () => gemSnap,
      getLoopbackOrigin: () => 'http://127.0.0.1:1',
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => relayJson }),
      sourceTimeoutMs: 30,
      intranetTimeoutMs: 40,
    })
    const started = Date.now()
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg', refresh: true })
    const elapsed = Date.now() - started
    assert.equal(res.ok, true)
    assert.equal(res.partial, true)
    assert.deepEqual(res.items.map(i => i.employee), ['gemini', 'intranet'])
    assert.equal(elapsed < 800, true, 'bounded by source timeout, elapsed=' + elapsed)
  }

  // 3) Intranet hangs -> abortable fetch timeout marks partial, DeepSeek + Gemini still returned promptly.
  {
    let aborted = false
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: async () => dsRecords,
      getGeminiSnapshot: () => gemSnap,
      getLoopbackOrigin: () => 'http://127.0.0.1:1',
      fetchImpl: (url, init) => new Promise(() => { init.signal?.addEventListener('abort', () => { aborted = true }) }),
      sourceTimeoutMs: 30,
      intranetTimeoutMs: 35,
    })
    const started = Date.now()
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg', refresh: true })
    const elapsed = Date.now() - started
    assert.equal(res.ok, true)
    assert.equal(res.partial, true)
    assert.deepEqual(res.items.map(i => i.employee), ['deepseek', 'gemini'])
    assert.equal(aborted, true, 'loopback fetch AbortController aborted on timeout')
    assert.equal(elapsed < 800, true, 'elapsed=' + elapsed)
  }

  // 4) All three fail -> still ok:true / partial:true / empty items (never throws, never 500).
  {
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: async () => { throw new Error('sc down') },
      getGeminiSnapshot: () => { throw new Error('bridge down') },
      getLoopbackOrigin: () => 'http://127.0.0.1:1',
      fetchImpl: async () => { throw new Error('relay down') },
    })
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg', refresh: true })
    assert.equal(res.ok, true)
    assert.equal(res.partial, true)
    assert.deepEqual(res.items, [])
    assert.equal(res.groupId, g.id)
    assert.equal(res.anchorSessionId, 'S-deg')
  }

  // 5) Intranet non-200 / malformed snapshot and missing source getters degrade to partial.
  {
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: async () => dsRecords,
      getGeminiSnapshot: () => gemSnap,
      getLoopbackOrigin: () => 'http://127.0.0.1:1',
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    })
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg', refresh: true })
    assert.equal(res.partial, true)
    assert.deepEqual(res.items.map(i => i.employee), ['deepseek', 'gemini'])

    const bare = createDmProgressService({ store, now: () => clock })
    const res2 = await bare.getDmProgress({ groupId: g.id, anchorSessionId: 'S-deg' })
    assert.equal(res2.ok, true)
    assert.equal(res2.partial, true)
    assert.deepEqual(res2.items, [])
  }

  // 6) Intranet URL encodes the session id; loopback origin trailing slash is normalized.
  {
    const urls = []
    const service = createDmProgressService({
      store, now: () => clock,
      getDeepSeekEvents: async () => [],
      getGeminiSnapshot: () => ({ turns: [] }),
      getLoopbackOrigin: () => 'http://127.0.0.1:55415/',
      fetchImpl: async (url) => { urls.push(url); return { ok: true, status: 200, json: async () => ({ tasks: [] }) } },
    })
    const res = await service.getDmProgress({ groupId: g.id, anchorSessionId: 'S a/b', refresh: true })
    assert.equal(res.partial, false)
    assert.deepEqual(urls, ['http://127.0.0.1:55415/dsh-relay/api/snapshot?dsh_session_id=S%20a%2Fb'])
  }
})

// ---------------------------------------------------------------------------
// 4. HTTP route: GET /agy-panel/api/group/dm-progress
// ---------------------------------------------------------------------------

test('route GET /api/group/dm-progress: schema, 3s cache + refresh=1, ephemeral r-*, errors, loopback-only', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = Date.parse('2026-12-21T03:00:00.000Z')
  const store = createGroupStore(path.join(dir, 'ec'), { now: () => clock })
  const g = store.createGroup({ name: '路由投影群', anchorSessionId: 'S-route', cwd: dir })
  store.appendMessage(g.id, { role: 'user', text: '群聊问题', createdAt: 4000 })
  store.addRun(g.id, { id: 'run-r', status: 'done', finishedAt: 5000, members: [], synthesis: null })

  const calls = { ds: [], gem: [], fetch: [] }
  const dsRecords = dmTurnRecords({ userAt: 5100, endAt: 5200, user: '路由私聊问题', reply: '路由私聊结论' })
  const gemSnap = { turns: [{ turn_id: 'turn-dm-route', status: 'completed', user_text: 'Gemini 路由问题', response: 'Gemini 路由结论', finished_at: iso(5300) }] }
  const relayJson = { ok: true, tasks: [{ id: 'r-dm-route', type: 'task', state: 'completed', user_text: '内网路由问题', result: '内网路由结论', finished_at: iso(5400) }] }
  const service = createDmProgressService({
    store,
    now: () => clock,
    getDeepSeekEvents: async (sid) => { calls.ds.push(sid); return dsRecords },
    getGeminiSnapshot: (sid) => { calls.gem.push(sid); return gemSnap },
    getLoopbackOrigin: () => 'http://127.0.0.1:18080',
    fetchImpl: async (url, init) => { calls.fetch.push({ url, init }); return { ok: true, status: 200, json: async () => relayJson } },
  })
  const resource = createGroupResource({
    store,
    runner: { capabilities: () => ({ relayBridge: false, deepseek: false, gemini: false }) },
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
    now: () => clock,
    dmProgress: service,
  })

  // Read-only GET only: never registered as a write path.
  assert.equal(GROUP_WRITE_PATHS.includes('/agy-panel/api/group/dm-progress'), false)

  const res = await resource(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}&anchor_session_id=S-route`))
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8')
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.groupId, g.id)
  assert.equal(body.anchorSessionId, 'S-route')
  assert.equal(body.sinceMs, 5000)
  assert.equal(body.partial, false)
  assert.equal(body.generated_at, iso(clock))
  assert.deepEqual(body.items.map(i => i.employee), ['deepseek', 'gemini', 'intranet'])
  assert.deepEqual(body.items.map(i => i.latestSummary), ['路由私聊结论', 'Gemini 路由结论', '内网路由结论'])
  assert.equal(calls.ds.length, 1)
  assert.equal(calls.gem.length, 1)
  assert.equal(calls.fetch.length, 1)

  // TTL hit: 2s later still cached (no source calls, same generated_at).
  clock += 2000
  const cached = await (await resource(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}&anchor_session_id=S-route`))).json()
  assert.equal(cached.generated_at, body.generated_at)
  assert.equal(calls.ds.length, 1)
  // refresh=1 forces recompute immediately.
  const forced = await (await resource(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}&anchor_session_id=S-route&refresh=1`))).json()
  assert.equal(calls.ds.length, 2)
  assert.equal(forced.generated_at, iso(clock))
  assert.equal(forced.sinceMs, 5000)
  // Room anchor is authoritative over a mismatched query anchor.
  const anchorMismatch = await (await resource(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}&anchor_session_id=S-evil`))).json()
  assert.equal(anchorMismatch.anchorSessionId, 'S-route')

  // Ephemeral, unpersisted native r-* room: sinceMs=0, no disk materialization.
  const beforeDs = calls.ds.length
  const ephRes = await resource(makeReq('GET', '/agy-panel/api/group/dm-progress?group_id=r-temp-room-1&anchor_session_id=S-temp'))
  assert.equal(ephRes.status, 200)
  const eph = await ephRes.json()
  assert.equal(eph.ok, true)
  assert.equal(eph.groupId, 'r-temp-room-1')
  assert.equal(eph.anchorSessionId, 'S-temp')
  assert.equal(eph.sinceMs, 0)
  assert.equal(eph.partial, false)
  assert.equal(eph.items.length, 3)
  assert.equal(calls.ds.length, beforeDs + 1)
  assert.equal(calls.ds[calls.ds.length - 1], 'S-temp')
  assert.equal(store.getGroupMeta('r-temp-room-1'), null, 'GET must not materialize a room on disk')

  // Same r-* id without anchor_session_id -> 404; unknown group -> 404; missing group_id -> 400.
  assert.equal((await resource(makeReq('GET', '/agy-panel/api/group/dm-progress?group_id=r-temp-room-1'))).status, 404)
  const nf = await resource(makeReq('GET', '/agy-panel/api/group/dm-progress?group_id=g-doesnotexist&anchor_session_id=S-x'))
  assert.equal(nf.status, 404)
  assert.equal((await nf.json()).code, 'GROUP_NOT_FOUND')
  const bad = await resource(makeReq('GET', '/agy-panel/api/group/dm-progress?anchor_session_id=S-x'))
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).code, 'INVALID_GROUP')

  // Same loopback GET guard as existing routes: cross-origin is rejected.
  const cross = await resource(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}`, { headers: { origin: 'http://evil.example' } }))
  assert.equal(cross.status, 403)

  // A throwing projector is still contained: controlled error envelope (not a Hang/OK with fabricated data).
  const broken = createGroupResource({
    store,
    runner: { capabilities: () => ({}) },
    server: { getPort: () => 18080, getProtocol: () => 'http:' },
    dmProgress: { getDmProgress: async () => { throw new Error('boom') } },
  })
  const brokenRes = await broken(makeReq('GET', `/agy-panel/api/group/dm-progress?group_id=${encodeURIComponent(g.id)}`))
  assert.equal(brokenRes.status, 500)
  const brokenBody = await brokenRes.json()
  assert.equal(brokenBody.ok, false)
  assert.equal(brokenBody.code, 'DM_PROGRESS_FAILED')
})

// ---------------------------------------------------------------------------
// 5. Runner: cross-member [群聊同步] injection
// ---------------------------------------------------------------------------

test('runner Phase 2: [群聊同步] injects other employees\' latest DM conclusion; skips self, stale, and newer-group-covered items; bounded options', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = 10_000
  const store = createGroupStore(path.join(dir, 'ec'), { now: () => clock })
  const g = store.createGroup({ name: '回流群', anchorSessionId: 'S-run', cwd: dir })
  store.updateGroup(g.id, { synthesis: false })
  store.appendMessage(g.id, { role: 'user', text: '初始问题', createdAt: 1000 })
  store.appendMessage(g.id, { role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', channel: 'local', text: 'DeepSeek 上次群聊结论', createdAt: 1200 })
  store.appendMessage(g.id, { role: 'member', memberId: 'gemini', displayName: 'Gemini', channel: 'agy', text: 'Gemini 群聊新结论', createdAt: 1600 })

  const projectCalls = []
  const dmProgress = {
    async project(opts) {
      projectCalls.push(opts)
      return {
        ok: true,
        items: [
          { employee: 'gemini', memberId: 'gemini', displayName: 'Gemini', turnCount: 1, latestAt: 1500, latestSummary: 'Gemini 私聊旧结论（已被群聊新结论覆盖）', running: false, turns: [] },
          { employee: 'intranet', memberId: 'intranet', displayName: '出差 DS', turnCount: 2, latestAt: 1700, latestSummary: '内网私聊结论', running: false, turns: [] },
          { employee: 'deepseek', memberId: 'deepseek', displayName: 'DeepSeek', turnCount: 1, latestAt: 1800, latestSummary: '不该带入自己的私聊', running: false, turns: [] },
        ],
      }
    },
  }
  const prompts = []
  const runner = createGroupRunner({
    store, autoSeed: false, now: () => clock, dmProgress,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal({ prompt }) { prompts.push(prompt); return { text: 'DeepSeek 本轮群聊回复' } }, cancelLocal() {} },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())
  const { run } = await runner.enqueueMessage({ groupId: g.id, text: '请继续', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(store.getRun(g.id, run.id).status, 'done')
  const prompt = prompts[0]
  assert.ok(prompt.includes('[群聊同步]\n- Gemini：Gemini 群聊新结论\n- 出差 DS（私聊最新结论）：内网私聊结论\n\n请继续'), prompt)
  assert.equal(prompt.includes('不该带入自己的私聊'), false, 'self DM must never be injected')
  assert.equal(prompt.includes('DeepSeek（私聊最新结论）'), false)
  assert.equal(prompt.includes('Gemini 私聊旧结论'), false, 'newer group conclusion wins over the older DM conclusion')
  assert.equal(projectCalls.length, 1)
  assert.deepEqual(projectCalls[0], {
    groupId: g.id,
    anchorSessionId: 'S-run',
    sinceMs: 1200,
    refresh: true,
    useCache: false,
    timeoutMs: 1500,
  })

  // GROUP_HANDOFF comment JSON example restored in configLine (kept after the old sentence so v18/v20 markers still match).
  assert.ok(prompt.includes('需交接时末尾附单行 GROUP_HANDOFF。'))
  assert.ok(prompt.includes('格式示例：<!-- GROUP_HANDOFF {"to":"<memberId>","task":"<一句话交接任务>","report":"<可选工作区报告路径>","effort":"high"} -->'))
  const example = /格式示例：(<!-- GROUP_HANDOFF (\{[^\n]*?\}) -->)/.exec(prompt)
  assert.ok(example)
  const parsedExample = JSON.parse(example[2])
  assert.deepEqual(Object.keys(parsedExample), ['to', 'task', 'report', 'effort'])
  // The restored marker format is still parsed/accepted by the real tail parser.
  const parsedTail = parseGroupHandoffTail('结论正文\n<!-- GROUP_HANDOFF {"to":"gemini","task":"请复核实现"} -->', {
    group: { members: [{ id: 'deepseek' }, { id: 'gemini', enabled: true }] },
    memberId: 'deepseek',
  })
  assert.equal(parsedTail.text, '结论正文')
  assert.deepEqual(parsedTail.handoff, { to: 'gemini', task: '请复核实现' })

  // Stale DM (latestAt <= called member's last group message) is not injected; projection window uses that timestamp.
  const g2 = store.createGroup({ name: '过期私聊群', anchorSessionId: 'S-run-2', cwd: dir })
  store.updateGroup(g2.id, { synthesis: false })
  store.appendMessage(g2.id, { role: 'user', text: '旧问题', createdAt: 1500 })
  store.appendMessage(g2.id, { role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', channel: 'local', text: 'DeepSeek 更新群聊结论', createdAt: 2000 })
  dmProgress.project = async (opts) => {
    projectCalls.push(opts)
    return {
      ok: true,
      items: [{ employee: 'gemini', memberId: 'gemini', displayName: 'Gemini', turnCount: 1, latestAt: 1900, latestSummary: '过期私聊结论', running: false, turns: [] }],
    }
  }
  await runner.enqueueMessage({ groupId: g2.id, text: '继续', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(store.getGroupDetail(g2.id).runs.at(-1).status, 'done')
  const prompt2 = prompts[1]
  assert.equal(prompt2.includes('过期私聊结论'), false)
  assert.equal(prompt2.includes('[群聊同步]'), false)
  assert.equal(projectCalls[1].sinceMs, 2000)
  assert.equal(projectCalls[1].anchorSessionId, 'S-run-2')

  // First participation (no prior own group message): window sinceMs=0 and DM conclusion is injected.
  const g3 = store.createGroup({ name: '首次参与群', anchorSessionId: 'S-run-3', cwd: dir })
  store.updateGroup(g3.id, { synthesis: false })
  store.appendMessage(g3.id, { role: 'user', text: '新问题', createdAt: 3000 })
  dmProgress.project = async (opts) => {
    projectCalls.push(opts)
    return {
      ok: true,
      items: [{ employee: 'gemini', memberId: 'gemini', displayName: 'Gemini', turnCount: 1, latestAt: 2500, latestSummary: '首次带入的私聊结论', running: false, turns: [] }],
    }
  }
  await runner.enqueueMessage({ groupId: g3.id, text: '首次', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.equal(projectCalls[2].sinceMs, 0)
  assert.ok(prompts[2].includes('[群聊同步]\n- Gemini（私聊最新结论）：首次带入的私聊结论\n\n首次'))
})

test('runner Phase 2: DM injection failure/timeout degrades silently to group-only delta and never blocks the send', async (t) => {
  const dir = makeTempDir()
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  let clock = 20_000
  const store = createGroupStore(path.join(dir, 'ec'), { now: () => clock })
  const makeGroup = (name, anchor) => {
    const g = store.createGroup({ name, anchorSessionId: anchor, cwd: dir })
    store.updateGroup(g.id, { synthesis: false })
    store.appendMessage(g.id, { role: 'member', memberId: 'deepseek', displayName: 'DeepSeek', channel: 'local', text: 'DeepSeek 上次群聊结论', createdAt: 1200 })
    store.appendMessage(g.id, { role: 'member', memberId: 'gemini', displayName: 'Gemini', channel: 'agy', text: 'Gemini 群聊结论', createdAt: 1500 })
    return g
  }
  const prompts = []
  const dmProgress = { project: async () => { throw new Error('projection exploded') } }
  const runner = createGroupRunner({
    store, autoSeed: false, now: () => clock, dmProgress,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal({ prompt }) { prompts.push(prompt); return { text: 'DeepSeek 回复' } }, cancelLocal() {} },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner.stop())

  // 1) Throwing projector: run still done, prompt carries the pure group delta.
  const gFail = makeGroup('失败降级群', 'S-fail')
  await runner.enqueueMessage({ groupId: gFail.id, text: '请回答', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  assert.ok(prompts[0].includes('[群聊同步]\n- Gemini：Gemini 群聊结论\n\n请回答'))
  assert.equal(prompts[0].includes('（私聊最新结论）'), false)

  // 2) Hanging projector: bounded by <= 1500ms, then pure group delta; run still completes.
  const gHang = makeGroup('超时降级群', 'S-hang')
  dmProgress.project = () => new Promise(() => {})
  const started = Date.now()
  await runner.enqueueMessage({ groupId: gHang.id, text: '请回答超时', override: { members: ['deepseek'] } })
  await runner.waitIdle()
  const elapsed = Date.now() - started
  assert.equal(store.getGroupDetail(gHang.id).runs.at(-1).status, 'done')
  assert.ok(prompts[1].includes('[群聊同步]\n- Gemini：Gemini 群聊结论\n\n请回答超时'))
  assert.equal(prompts[1].includes('（私聊最新结论）'), false)
  assert.equal(elapsed >= 1400 && elapsed < 3500, true, 'injection must stop at the 1500ms budget, elapsed=' + elapsed)

  // 3) Real projector integration: Gemini bridge snapshot DM conclusion reaches the prompt via the shared service.
  const gReal = makeGroup('真实投影群', 'S-real')
  const service = createDmProgressService({
    store,
    now: () => clock,
    getDeepSeekEvents: async () => [],
    getGeminiSnapshot: () => ({
      turns: [
        { turn_id: 'turn-grp-real', status: 'completed', user_text: '[群聊同步]\n- DeepSeek：x', response: '群聊回合', finished_at: iso(1300) },
        { turn_id: 'turn-dm-real', status: 'completed', user_text: 'Gemini 私聊问题', response: '共享服务投影出来的私聊结论', finished_at: iso(1700) },
      ],
    }),
    getLoopbackOrigin: () => 'http://127.0.0.1:1',
    fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
  })
  const runner2 = createGroupRunner({
    store, autoSeed: false, now: () => clock, dmProgress: service,
    adapters: {
      deepseek: { isAvailable: () => true, async callLocal({ prompt }) { prompts.push(prompt); return { text: 'DeepSeek 回复' } }, cancelLocal() {} },
      gemini: { isAvailable: () => false },
      relay: { isAvailable: () => false },
    },
  })
  t.after(() => runner2.stop())
  await runner2.enqueueMessage({ groupId: gReal.id, text: '请用私聊进展', override: { members: ['deepseek'] } })
  await runner2.waitIdle()
  // lastSelfGroupMsgAt=1200; Gemini DM finished_at is now (clock=20000) > 1200; no Gemini group msg after it -> injected.
  assert.ok(prompts[2].includes('- Gemini（私聊最新结论）：共享服务投影出来的私聊结论'), prompts[2])
  assert.equal(prompts[2].includes('群聊回合'), false)
})

// ---------------------------------------------------------------------------
// 6. Host wiring in index.js (loopback relay snapshot + passive DeepSeek events)
// ---------------------------------------------------------------------------

test('index apply(): dm-progress route reads DeepSeek events passively with maxMessages:60 and intranet loopback snapshot', async (t) => {
  const root = makeTempDir('agy-ec-p2-index-')
  const clock = Date.parse('2026-12-21T04:00:00.000Z')
  const dsRecords = dmTurnRecords({ userAt: clock - 300, endAt: clock - 250, user: '索引群私聊问题', reply: '索引群私聊结论' })
  const relayRequests = []
  const server = http.createServer((req, res) => {
    relayRequests.push(req.url)
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({
      ok: true,
      tasks: [{ id: 'r-index-dm', type: 'task', state: 'completed', user_text: '索引内网问题', result: '索引内网结论', finished_at: new Date(clock - 100).toISOString() }],
    }))
  })
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve) })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const port = server.address().port
  const scCalls = []
  const services = {
    sessionController: {
      events: async (req) => { scCalls.push(req); return { cursor: 10, records: dsRecords } },
    },
  }
  const routes = []
  const disposers = []
  const ctx = {
    webServer: {
      port,
      protocol: 'http:',
      register(r) { routes.push(r); return () => {} },
    },
    get(name) { return services[name] },
    effect(fn) { const d = fn(); if (typeof d === 'function') disposers.push(d); return d },
  }
  apply(ctx, {
    bridgeDir: path.join(root, 'bridge'),
    groupDir: path.join(root, 'groups'),
    relayPath: path.join(root, 'relay.py'),
    // Isolate the opt-in Codex DM progress source from the machine's real
    // ~/.dsh/codex-bridge/runs (this test asserts the 3 original sources).
    codexBridgeDir: path.join(root, 'codex-bridge'),
  })
  t.after(() => { for (const d of disposers.reverse()) { try { d() } catch { /* ignore */ } } fs.rmSync(root, { recursive: true, force: true }) })
  const route = routes.find(r => r.path === '/agy-panel')
  assert.ok(route)
  assert.equal(routes.some(r => r.path === '/agy-panel/api/group/dm-progress'), false, 'dm-progress is a read-only GET resource, not a write handler')

  const res = await route.resource(makeReq('GET', '/agy-panel/api/group/dm-progress?group_id=r-index-temp&anchor_session_id=S-index', { port }))
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.ok, true)
  assert.equal(body.groupId, 'r-index-temp')
  assert.equal(body.anchorSessionId, 'S-index')
  assert.equal(body.sinceMs, 0)
  assert.equal(body.partial, false)
  assert.deepEqual(body.items.map(i => i.employee), ['deepseek', 'intranet'])
  assert.equal(body.items[0].latestSummary, '索引群私聊结论')
  assert.equal(body.items[1].latestSummary, '索引内网结论')
  assert.deepEqual(scCalls[0], { address: { kind: 'session', sessionId: 'S-index' }, maxMessages: 60 })
  assert.deepEqual(relayRequests, ['/dsh-relay/api/snapshot?dsh_session_id=S-index'])
})

// ---------------------------------------------------------------------------
// 7. v22: Codex is the 4th read-only DM progress employee
// ---------------------------------------------------------------------------

test('v22: codex joins DM progress as the 4th employee, keeping optional status/usage and an honest running summary', async (t) => {
  const dir = makeTempDir('dsh-v22-codex-dm-')
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const usage = { input_tokens: 3, cached_input_tokens: 1, output_tokens: 2, reasoning_output_tokens: 0 }
  const response = buildDmProgressResponse({
    groupId: 'r-codex',
    anchorSessionId: 'S-codex',
    generatedAt: iso(1),
    sources: {
      codex: {
        running: false,
        turns: [{
          id: 'codex-run-1', userText: '（ChatGPT 私聊）', replyText: 'ChatGPT 结论',
          finishedAt: 1200, status: 'done', usage,
        }],
      },
    },
  })
  assert.deepEqual(response.items.map(i => i.employee), ['codex'])
  const item = response.items[0]
  assert.equal(item.memberId, 'codex')
  assert.equal(item.displayName, 'ChatGPT')
  assert.equal(item.latestSummary, 'ChatGPT 结论')
  assert.deepEqual(item.turns[0], {
    id: 'codex-run-1', userText: '（ChatGPT 私聊）', replyText: 'ChatGPT 结论',
    finishedAt: 1200, status: 'done', usage,
  })

  // A running codex turn (no reply yet) projects with running:true and a status
  // label, never a fabricated reply.
  const running = buildDmProgressResponse({
    sources: {
      codex: { running: true, turns: [{ id: 'codex-run-2', userText: '（ChatGPT 私聊）', replyText: '', finishedAt: 1300, status: 'running' }] },
    },
  })
  assert.equal(running.items.length, 1)
  assert.equal(running.items[0].employee, 'codex')
  assert.equal(running.items[0].running, true)
  assert.equal(running.items[0].latestSummary, '正在处理…')
  assert.equal(running.items[0].turns[0].status, 'running')
  assert.equal(running.items[0].turns[0].replyText, '')

  // Sources without a status (DeepSeek/Gemini/intranet) keep the exact old
  // shape: no status/usage keys are invented for them.
  const legacy = buildDmProgressResponse({
    sources: {
      deepseek: { turns: [{ id: 'deepseek-1', userText: 'u', replyText: 'r', finishedAt: 1000 }] },
    },
  })
  assert.equal('status' in legacy.items[0].turns[0], false)
  assert.equal('usage' in legacy.items[0].turns[0], false)
})
