import test from 'node:test'
import assert from 'node:assert/strict'

import peakRouterDefault, {
  HOLIDAY_VALLEY,
  HOLIDAY_VALLEY_LIST,
  DEEPSEEK_PEAK_HOURS,
  PEAK_LABEL,
  VALLEY_LABEL,
  getDeepSeekPeakState,
  isDeepSeekPeak,
  classifyTaskDomain,
  decidePeakCodingRoute,
} from '../group-peak-router.js'

// Build a Date from Beijing wall-clock time, independent of the host timezone.
// e.g. bj('2026-12-21T09:00:00') === 2026-12-21T01:00:00.000Z
function bj(local) {
  return new Date(local + '+08:00')
}

function iso(local) {
  return bj(local).toISOString()
}

function beijingDow(dateKey) {
  // Noon Beijing is the same UTC calendar date, so getUTCDay is the Beijing weekday.
  return new Date(dateKey + 'T12:00:00+08:00').getUTCDay()
}

const PEAK_TEXT = '帮我实现一个登录接口并跑测试'
const PLANNING_TEXT = '帮我调研一下 Redis 方案并写长文档'
const REVIEW_TEXT = '让 DeepSeek 复核这个改动'
const UNKNOWN_TEXT = '今天天气怎么样'

// Shape produced by isCodexQuotaAvailable(...)-compatible probes (both windows healthy).
const AVAILABLE_QUOTA = {
  ok: true,
  ordinaryUsageAllowed: true,
  spendControlReached: false,
  rateLimitReachedType: null,
  fiveH: { remainingPct: 98, windowMinutes: 300 },
  weekly: { remainingPct: 80, windowMinutes: 10080 },
}

// Fixed peak/valley states (never read the real clock for routing assertions).
const PEAK_STATE = getDeepSeekPeakState(bj('2026-12-21T10:00:00')) // Monday 10:00
const VALLEY_STATE = getDeepSeekPeakState(bj('2026-12-26T10:00:00')) // Saturday 10:00

test('HOLIDAY_VALLEY: same-source 2026–2027 day-off list (33 + 29 days), sorted export, make-up weekends not listed', () => {
  const y2026 = HOLIDAY_VALLEY_LIST.filter(d => d.startsWith('2026-'))
  const y2027 = HOLIDAY_VALLEY_LIST.filter(d => d.startsWith('2027-'))
  assert.equal(y2026.length, 33)
  assert.equal(y2027.length, 29)
  assert.equal(HOLIDAY_VALLEY_LIST.length, 62)
  assert.deepEqual([...HOLIDAY_VALLEY_LIST], [...HOLIDAY_VALLEY_LIST].sort())
  // Representative statutory holidays (元旦/春节/清明/劳动节/端午/中秋/国庆), 2026 and 2027.
  for (const d of [
    '2026-01-01', '2026-02-16', '2026-02-23', '2026-04-04', '2026-05-01', '2026-06-19',
    '2026-09-25', '2026-10-01', '2026-10-07',
    '2027-01-01', '2027-02-08', '2027-02-13', '2027-04-03', '2027-05-01', '2027-06-09',
    '2027-09-15', '2027-10-01', '2027-10-07',
  ]) {
    assert.equal(HOLIDAY_VALLEY[d], 1, d + ' must be a holiday-valley day')
  }
  // Make-up weekend workdays are NOT in the holiday list: they are valley via the weekend rule.
  for (const d of ['2026-01-04', '2026-02-14', '2026-02-28', '2026-05-09', '2026-09-20', '2026-10-10',
    '2027-01-31', '2027-02-14', '2027-05-08', '2027-09-26', '2027-10-09']) {
    assert.equal(HOLIDAY_VALLEY[d], undefined, d + ' is a make-up weekend, not a statutory holiday entry')
  }
  assert.deepEqual(DEEPSEEK_PEAK_HOURS, [[9, 12], [14, 18]])
  assert.equal(PEAK_LABEL, '高峰时段（2×）')
  assert.equal(VALLEY_LABEL, '谷价时段（1×）')
})

test('every 2026/2027 statutory holiday is valley all day (incl. Spring Festival); weekday holidays say so in reason', () => {
  for (const dateKey of HOLIDAY_VALLEY_LIST) {
    const dow = beijingDow(dateKey)
    for (const time of ['00:00:00', '09:30:00', '11:59:59', '12:00:00', '14:30:00', '17:30:00', '23:59:59']) {
      const state = getDeepSeekPeakState(bj(`${dateKey}T${time}`))
      assert.equal(state.isPeak, false, `${dateKey} ${time} must be valley`)
      assert.equal(state.period, 'valley')
      assert.equal(state.label, '谷价时段（1×）')
      assert.equal(isDeepSeekPeak(bj(`${dateKey}T${time}`)), false)
      if (dow === 0 || dow === 6) {
        assert.ok(state.reason.includes('周末'), `${dateKey} ${time} weekend reason: ${state.reason}`)
      } else {
        assert.ok(state.reason.includes('法定节假日'), `${dateKey} ${time} weekday-holiday reason: ${state.reason}`)
        assert.ok(state.reason.includes(dateKey), state.reason)
      }
    }
  }
  // Spring Festival examples called out by the task (2026-02-16 and 2027-02-08 are Mondays).
  assert.equal(beijingDow('2026-02-16'), 1)
  assert.equal(beijingDow('2027-02-08'), 1)
  for (const local of ['2026-02-16T10:00:00', '2027-02-08T10:00:00', '2027-02-05T15:00:00']) {
    const s = getDeepSeekPeakState(bj(local))
    assert.equal(s.isPeak, false, local)
    assert.equal(s.period, 'valley')
    assert.ok(s.reason.includes('法定节假日'), s.reason)
  }
})

test('normal weekday half-open boundaries: 09:00 peak, 12:00 valley, 14:00 peak, 18:00 valley (Beijing UTC+8)', () => {
  const cases = [
    ['2026-12-21T08:59:59', false],
    ['2026-12-21T09:00:00', true],
    ['2026-12-21T10:00:00', true],
    ['2026-12-21T11:59:59', true],
    ['2026-12-21T12:00:00', false],
    ['2026-12-21T13:59:59', false],
    ['2026-12-21T14:00:00', true],
    ['2026-12-21T15:00:00', true],
    ['2026-12-21T17:59:59', true],
    ['2026-12-21T18:00:00', false],
    ['2026-12-21T18:00:01', false],
    ['2026-12-21T23:59:59', false],
    ['2026-12-22T00:00:00', false],
    ['2026-12-22T09:00:00', true],
  ]
  // 2026-12-21 is a Monday; 2026-12-22 is a Tuesday.
  assert.equal(beijingDow('2026-12-21'), 1)
  for (const [local, expectedPeak] of cases) {
    const s = getDeepSeekPeakState(bj(local))
    assert.equal(s.isPeak, expectedPeak, local)
    assert.equal(isDeepSeekPeak(bj(local)), expectedPeak, local)
    assert.equal(s.period, expectedPeak ? 'peak' : 'valley', local)
    assert.equal(s.label, expectedPeak ? '高峰时段（2×）' : '谷价时段（1×）', local)
    assert.equal(typeof s.reason, 'string')
    assert.ok(s.reason.length > 0)
    if (expectedPeak) {
      assert.ok(s.reason.includes('高峰'), local + ' reason: ' + s.reason)
      assert.ok(s.reason.includes('2×'), local + ' reason: ' + s.reason)
    } else {
      assert.ok(s.reason.includes('1×'), local + ' reason: ' + s.reason)
    }
  }
  // Same instant expressed in UTC (01:00Z = 09:00 Beijing) is peak — Beijing time, not host TZ.
  assert.equal(isDeepSeekPeak(new Date('2026-12-21T01:00:00.000Z')), true)
  assert.equal(isDeepSeekPeak(new Date('2026-12-21T04:00:00.000Z')), false) // 12:00 Beijing
  // Other weekdays behave the same (Friday 2026-12-25 and Thursday 2026-12-24).
  assert.equal(getDeepSeekPeakState(bj('2026-12-25T10:00:00')).isPeak, true)
  assert.equal(getDeepSeekPeakState(bj('2026-12-25T18:00:00')).isPeak, false)
  assert.equal(getDeepSeekPeakState(bj('2026-12-24T14:00:00')).isPeak, true)
})

test('weekends AND make-up weekend workdays are valley all day (weekend rule wins, never peak)', () => {
  const days = [
    '2026-01-04', // Sunday, make-up workday for New Year
    '2026-02-14', // Saturday, make-up workday for Spring Festival
    '2026-02-28', // Saturday, make-up workday
    '2026-05-09', // Saturday, make-up workday for Labour Day
    '2026-09-20', // Sunday, make-up workday for National Day
    '2026-10-10', // Saturday, make-up workday for National Day
    '2026-12-26', // ordinary Saturday
    '2026-12-27', // ordinary Sunday
    '2027-01-31', // Sunday, make-up workday for Spring Festival
    '2027-02-14', // Sunday, make-up workday for Spring Festival
    '2027-05-08', // Saturday, make-up workday for Labour Day
    '2027-09-26', // Sunday, make-up workday for National Day
    '2027-10-09', // Saturday, make-up workday for National Day
  ]
  for (const dateKey of days) {
    const dow = beijingDow(dateKey)
    assert.ok(dow === 0 || dow === 6, dateKey + ' must be a Saturday/Sunday')
    for (const time of ['00:00:00', '09:00:00', '10:00:00', '11:59:59', '14:00:00', '17:00:00', '18:00:00']) {
      const state = getDeepSeekPeakState(bj(`${dateKey}T${time}`))
      assert.equal(state.isPeak, false, `${dateKey} ${time} weekend must be valley`)
      assert.equal(state.period, 'valley')
      assert.equal(state.label, '谷价时段（1×）')
      assert.ok(state.reason.includes('周末'), `${dateKey} ${time} reason: ${state.reason}`)
    }
  }
  // A weekend between two holidays is still valley; it does not become peak.
  assert.equal(getDeepSeekPeakState(bj('2027-02-14T10:00:00')).isPeak, false)
})

test('nextChangeAt: strict next Beijing flip edge across lunch, evening, weekend, holidays', () => {
  const cases = [
    ['2026-12-21T08:00:00', '2026-12-21T09:00:00'], // before morning peak -> 09:00
    ['2026-12-21T10:00:00', '2026-12-21T12:00:00'], // morning peak -> 12:00 valley
    ['2026-12-21T12:00:00', '2026-12-21T14:00:00'], // 12:00 is already valley -> 14:00 peak
    ['2026-12-21T12:00:01', '2026-12-21T14:00:00'],
    ['2026-12-21T14:00:00', '2026-12-21T18:00:00'], // 14:00 already peak -> 18:00 valley
    ['2026-12-21T17:59:59', '2026-12-21T18:00:00'],
    ['2026-12-21T18:00:00', '2026-12-22T09:00:00'], // 18:00 already valley -> next weekday 09:00
    ['2026-12-25T18:00:00', '2026-12-28T09:00:00'], // Friday evening -> Monday 09:00
    ['2026-12-26T10:00:00', '2026-12-28T09:00:00'], // Saturday -> Monday 09:00
    ['2026-10-01T10:00:00', '2026-10-08T09:00:00'], // National Day holiday Thu -> first workday 09:00
    ['2027-02-08T10:00:00', '2027-02-15T09:00:00'], // Spring Festival Mon -> Mon after (2/14 is Sunday) 09:00
    ['2027-06-09T10:00:00', '2027-06-10T09:00:00'], // one-day Dragon Boat holiday Wed -> Thu 09:00
  ]
  for (const [from, to] of cases) {
    const state = getDeepSeekPeakState(bj(from))
    assert.equal(state.nextChangeAt, iso(to), `${from} -> ${to}`)
    // The flip instant really has the opposite state.
    assert.notEqual(getDeepSeekPeakState(bj(to)).isPeak, state.isPeak, `${from} -> ${to} must flip`)
  }
  // Invalid time: safe valley fallback, no next change.
  for (const bad of ['not-a-date', new Date('invalid')]) {
    const state = getDeepSeekPeakState(bad)
    assert.deepEqual(state, {
      isPeak: false,
      period: 'valley',
      label: '谷价时段（1×）',
      reason: '时间无效，按谷价时段（1×）处理',
      nextChangeAt: null,
    })
  }
  // Default argument still returns the documented shape (no assertion on the real clock's value).
  const viaDefault = getDeepSeekPeakState()
  assert.deepEqual(Object.keys(viaDefault).sort(), ['isPeak', 'label', 'nextChangeAt', 'period', 'reason'])
  assert.equal(typeof viaDefault.isPeak, 'boolean')
  assert.equal(typeof isDeepSeekPeak(), 'boolean')
})

test('classifyTaskDomain: typical sentences, conservative keywords, explicit cross-review precedence', () => {
  // Coding.
  let r = classifyTaskDomain(PEAK_TEXT)
  assert.equal(r.domain, 'coding')
  assert.equal(r.coding, true)
  assert.equal(r.planning, false)
  assert.equal(r.crossReview, false)
  for (const kw of ['实现', '接口', '测试']) assert.ok(r.matched.includes(kw), 'coding matched: ' + JSON.stringify(r.matched))
  r = classifyTaskDomain('帮我修复这个 bug')
  assert.equal(r.domain, 'coding')
  assert.ok(r.matched.includes('修复') && r.matched.includes('bug'), JSON.stringify(r.matched))
  r = classifyTaskDomain('帮我重构这个组件并排查报错')
  assert.equal(r.domain, 'coding')
  for (const kw of ['重构', '组件', '排查', '报错']) assert.ok(r.matched.includes(kw), JSON.stringify(r.matched))
  r = classifyTaskDomain('please debug and test this function')
  assert.equal(r.domain, 'coding')
  for (const kw of ['debug', 'test', 'function']) assert.ok(r.matched.includes(kw), JSON.stringify(r.matched))
  for (const text of ['写代码', '改代码', '请帮我调试一下', '这个脚本报错了', '实现一个函数', '写单测覆盖这个接口', 'refactor the module and fix tests']) {
    assert.equal(classifyTaskDomain(text).domain, 'coding', 'expected coding: ' + text)
  }

  // Planning / research / design / long docs.
  r = classifyTaskDomain(PLANNING_TEXT)
  assert.equal(r.domain, 'planning')
  assert.equal(r.planning, true)
  assert.equal(r.coding, false)
  assert.equal(r.crossReview, false)
  for (const kw of ['调研', '长文档']) assert.ok(r.matched.includes(kw), JSON.stringify(r.matched))
  r = classifyTaskDomain('帮我做一份 PRD 和 UI 视觉设计')
  assert.equal(r.domain, 'planning')
  assert.equal(r.coding, false)
  for (const kw of ['prd', 'ui', '视觉', '设计']) assert.ok(r.matched.includes(kw), JSON.stringify(r.matched))
  for (const text of ['帮我规划一下下季度路线图', '整理成一份总结', '把这两份方案对比一下', '写一段产品文案', '翻译这篇长文', 'please research the design and write a long document']) {
    assert.equal(classifyTaskDomain(text).domain, 'planning', 'expected planning: ' + text)
  }

  // Explicit cross-review / second-opinion phrases -> cross_review.
  r = classifyTaskDomain(REVIEW_TEXT)
  assert.equal(r.domain, 'cross_review')
  assert.equal(r.crossReview, true)
  assert.ok(r.matched.includes('复核'), JSON.stringify(r.matched))
  for (const text of ['二次排查一下这个登录问题', '交叉验证一下这个结论', '两家都看一下这个改动', '安排交叉评审', '做一次相互评审', '请独立评审这个方案', '麻烦再复核一遍报错']) {
    const x = classifyTaskDomain(text)
    assert.equal(x.domain, 'cross_review', 'expected cross_review: ' + text)
    assert.equal(x.crossReview, true, text)
  }
  // Explicit review wins even when coding/planning keywords are present.
  r = classifyTaskDomain('让 DeepSeek 复核这个实现和测试')
  assert.equal(r.domain, 'cross_review')
  assert.equal(r.crossReview, true)
  assert.equal(r.coding, true)
  assert.ok(r.matched.includes('复核') && r.matched.includes('实现') && r.matched.includes('测试'), JSON.stringify(r.matched))

  // Unknown / small talk.
  r = classifyTaskDomain(UNKNOWN_TEXT)
  assert.deepEqual(r, { domain: 'unknown', coding: false, planning: false, crossReview: false, matched: [] })
  for (const text of ['', '   ', null, undefined, '帮我订一张去上海的机票', '随便聊聊今天的安排']) {
    const x = classifyTaskDomain(text)
    assert.equal(x.domain, 'unknown', 'expected unknown: ' + String(text))
    assert.equal(x.coding, false)
    assert.equal(x.planning, false)
    assert.equal(x.crossReview, false)
  }

  // Avoid obvious false positives: 测试环境 is not coding; 重新 itself is not coding; "latest" is not "test".
  r = classifyTaskDomain('帮我搭一下测试环境')
  assert.equal(r.domain, 'unknown', '测试环境 must not be classified as coding: ' + JSON.stringify(r))
  assert.equal(r.coding, false)
  for (const text of ['重新整理一下这份清单', '帮我把这段文字重新排版', '给我 the latest news', '最新版本怎么样']) {
    assert.equal(classifyTaskDomain(text).coding, false, 'must not be coding: ' + text)
  }
  // But a real testing request next to it still counts.
  assert.equal(classifyTaskDomain('帮我实现一个接口并跑测试').coding, true)

  // Planning is checked before coding in `domain` (design decision-tree order),
  // while both raw flags stay true.
  r = classifyTaskDomain('帮我设计并实现登录页面')
  assert.equal(r.domain, 'planning')
  assert.equal(r.planning, true)
  assert.equal(r.coding, true)
})

test('decidePeakCodingRoute: switch off / explicit review / planning / unknown are not auto-routed by peak+quota', () => {
  // routingEnabled === false -> never handled, target null, reason mentions switch-off.
  let res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: AVAILABLE_QUOTA, routingEnabled: false })
  assert.deepEqual(Object.keys(res).sort(), ['handled', 'peak', 'quotaAvailable', 'quotaReason', 'reason', 'targetId'])
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)
  assert.ok(res.reason.includes('关闭'), res.reason)
  assert.deepEqual(res.peak, PEAK_STATE)
  assert.equal(res.quotaAvailable, true)
  assert.equal(res.quotaReason, 'ChatGPT 5h 剩 98% / 周剩 80%')
  // Switch off also wins for planning text.
  res = decidePeakCodingRoute({ text: PLANNING_TEXT, peak: VALLEY_STATE, quota: AVAILABLE_QUOTA, routingEnabled: false })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)

  // Explicit cross-review -> handled false, target null, reason mentions review; no override.
  res = decidePeakCodingRoute({ text: REVIEW_TEXT, peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)
  assert.ok(res.reason.includes('复核'), res.reason)
  assert.equal(res.quotaAvailable, true)
  res = decidePeakCodingRoute({ text: '二次排查一下这个登录接口报错', peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, false, 'explicit 二次排查 must not be overridden even though 接口/报错 are coding words')
  assert.equal(res.targetId, null)
  assert.ok(res.reason.includes('复核') || res.reason.includes('二次排查'), res.reason)
  res = decidePeakCodingRoute({ text: '交叉验证：帮我实现登录接口', peak: PEAK_STATE, quota: null })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)

  // Planning -> Gemini regardless of peak/valley and quota.
  for (const peak of [PEAK_STATE, VALLEY_STATE]) {
    for (const quota of [AVAILABLE_QUOTA, null]) {
      res = decidePeakCodingRoute({ text: PLANNING_TEXT, peak, quota })
      assert.equal(res.handled, true)
      assert.equal(res.targetId, 'gemini')
      assert.equal(res.reason, '自动路由：命中规划/调研/设计类任务 → Gemini')
    }
  }
  // Quota fields are always reported even for the Gemini branch.
  res = decidePeakCodingRoute({ text: PLANNING_TEXT, peak: PEAK_STATE, quota: null })
  assert.equal(res.quotaAvailable, false)
  assert.equal(res.quotaReason, 'ChatGPT 配额状态未知')
  // Planning wins over coding when both match (decision-tree order).
  res = decidePeakCodingRoute({ text: '帮我设计并实现登录页面', peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, true)
  assert.equal(res.targetId, 'gemini')

  // Unknown -> not handled.
  res = decidePeakCodingRoute({ text: UNKNOWN_TEXT, peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)
  assert.ok(res.reason.includes('未命中'), res.reason)
  assert.equal(res.quotaAvailable, true)
  res = decidePeakCodingRoute({ text: '帮我搭一下测试环境', peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)
})

test('decidePeakCodingRoute: coding in peak with usable ChatGPT quota -> codex, with exact Chinese reasons', () => {
  // Both windows healthy: reason is composed from the availability verdict.
  let res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, true)
  assert.equal(res.targetId, 'codex')
  assert.equal(res.quotaAvailable, true)
  assert.equal(res.quotaReason, 'ChatGPT 5h 剩 98% / 周剩 80%')
  assert.equal(res.reason, '自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% / 周剩 80% → ChatGPT')
  assert.deepEqual(res.peak, PEAK_STATE)

  // Only the 5h window present -> the example wording from the design.
  res = decidePeakCodingRoute({
    text: PEAK_TEXT,
    peak: PEAK_STATE,
    quota: { ok: true, ordinaryUsageAllowed: true, fiveH: { remainingPct: 98 } },
  })
  assert.equal(res.handled, true)
  assert.equal(res.targetId, 'codex')
  assert.equal(res.quotaReason, 'ChatGPT 5h 剩 98%')
  assert.equal(res.reason, '自动路由：DeepSeek 峰期 + ChatGPT 5h 剩 98% → ChatGPT')

  // Only the weekly window present.
  res = decidePeakCodingRoute({
    text: PEAK_TEXT,
    peak: PEAK_STATE,
    quota: { ok: true, ordinaryUsageAllowed: true, weekly: { remainingPct: 61.5 } },
  })
  assert.equal(res.targetId, 'codex')
  assert.equal(res.quotaReason, 'ChatGPT 周剩 61.5%')
  assert.equal(res.reason, '自动路由：DeepSeek 峰期 + ChatGPT 周剩 61.5% → ChatGPT')

  // 5h still usable but weekly below the optional low-water floor -> unavailable.
  const lowWeekly = { ok: true, ordinaryUsageAllowed: true, fiveH: { remainingPct: 80 }, weekly: { remainingPct: 4 } }
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: lowWeekly, minRemainingPct: 5 }).targetId, 'deepseek')
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: lowWeekly, minRemainingPct: 3 }).targetId, 'codex')
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: lowWeekly }).targetId, 'codex')
})

test('decidePeakCodingRoute: coding in peak with exhausted/unknown ChatGPT quota -> conservative DeepSeek fallback', () => {
  // Probe unknown (null / failed) -> fallback, reason names unknown + quotaReason + 回退 DeepSeek.
  for (const quota of [null, undefined, { ok: false, code: 'cli-timeout' }, { ok: false, code: 'failed' }]) {
    const res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota })
    assert.equal(res.handled, true)
    assert.equal(res.targetId, 'deepseek')
    assert.equal(res.quotaAvailable, false)
    assert.equal(res.quotaReason, 'ChatGPT 配额状态未知')
    assert.ok(res.reason.includes('ChatGPT 配额状态未知'), res.reason)
    assert.ok(res.reason.includes('回退 DeepSeek'), res.reason)
    assert.ok(res.reason.includes('DeepSeek 峰期'), res.reason)
    assert.ok(res.reason.includes(res.quotaReason), res.reason)
  }
  // Not logged in -> specific controlled reason, still fallback.
  let res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: { ok: false, code: 'cli-not-logged-in' } })
  assert.equal(res.targetId, 'deepseek')
  assert.equal(res.quotaAvailable, false)
  assert.equal(res.quotaReason, 'ChatGPT 未登录')
  assert.ok(res.reason.includes('ChatGPT 未登录') && res.reason.includes('回退 DeepSeek'), res.reason)

  // 5h exhausted.
  res = decidePeakCodingRoute({
    text: PEAK_TEXT,
    peak: PEAK_STATE,
    quota: { ok: true, ordinaryUsageAllowed: true, fiveH: { remainingPct: 0 }, weekly: { remainingPct: 50 } },
  })
  assert.equal(res.handled, true)
  assert.equal(res.targetId, 'deepseek')
  assert.equal(res.quotaAvailable, false)
  assert.equal(res.quotaReason, 'ChatGPT 5h 配额不足（剩 0%）')
  assert.ok(res.reason.includes(res.quotaReason), res.reason)
  assert.ok(res.reason.includes('回退 DeepSeek'), res.reason)

  // Weekly exhausted.
  res = decidePeakCodingRoute({
    text: PEAK_TEXT,
    peak: PEAK_STATE,
    quota: { ok: true, ordinaryUsageAllowed: true, fiveH: { remainingPct: 70 }, weekly: { remainingPct: 0 } },
  })
  assert.equal(res.targetId, 'deepseek')
  assert.equal(res.quotaAvailable, false)
  assert.equal(res.quotaReason, 'ChatGPT 周配额不足（剩 0%）')
  assert.ok(res.reason.includes(res.quotaReason) && res.reason.includes('回退 DeepSeek'), res.reason)

  // Restricted account / spend cap / explicit reached type.
  for (const [quota, expectedReasonPart] of [
    [{ ok: true, ordinaryUsageAllowed: false, fiveH: { remainingPct: 90 }, weekly: { remainingPct: 90 } }, '当前额度已受限'],
    [{ ok: true, ordinaryUsageAllowed: true, spendControlReached: true, fiveH: { remainingPct: 90 }, weekly: { remainingPct: 90 } }, '已触发消费上限'],
    [{ ok: true, ordinaryUsageAllowed: true, rateLimitReachedType: 'five_hour', fiveH: { remainingPct: 90 }, weekly: { remainingPct: 90 } }, '已达限额（five_hour）'],
  ]) {
    res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota })
    assert.equal(res.targetId, 'deepseek', expectedReasonPart)
    assert.equal(res.quotaAvailable, false)
    assert.ok(res.quotaReason.includes(expectedReasonPart), res.quotaReason)
    assert.ok(res.reason.includes(res.quotaReason) && res.reason.includes('回退 DeepSeek'), res.reason)
  }

  // Optional low-water threshold: remaining 5% with minRemainingPct 5 is "not enough".
  const fivePct = { ok: true, ordinaryUsageAllowed: true, fiveH: { remainingPct: 5 }, weekly: { remainingPct: 100 } }
  res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: fivePct, minRemainingPct: 5 })
  assert.equal(res.targetId, 'deepseek')
  assert.equal(res.quotaAvailable, false)
  assert.ok(res.quotaReason.includes('5h 配额不足（剩 5%）'), res.quotaReason)
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, quota: fivePct, minRemainingPct: 0 }).targetId, 'codex')
})

test('decidePeakCodingRoute: coding in valley -> DeepSeek regardless of quota; unknown -> untouched', () => {
  for (const quota of [AVAILABLE_QUOTA, null, { ok: false, code: 'cli-not-logged-in' }]) {
    const res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: VALLEY_STATE, quota })
    assert.equal(res.handled, true)
    assert.equal(res.targetId, 'deepseek')
    assert.equal(res.reason, '自动路由：DeepSeek 谷期 → DeepSeek')
    assert.deepEqual(res.peak, VALLEY_STATE)
  }
  // quotaAvailable still reflects the probe so the UI can show it.
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: VALLEY_STATE, quota: AVAILABLE_QUOTA }).quotaAvailable, true)
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: VALLEY_STATE, quota: null }).quotaAvailable, false)
  assert.equal(decidePeakCodingRoute({ text: PEAK_TEXT, peak: VALLEY_STATE, quota: null }).quotaReason, 'ChatGPT 配额状态未知')

  // Unknown text -> untouched even in peak with full quota.
  const res = decidePeakCodingRoute({ text: UNKNOWN_TEXT, peak: PEAK_STATE, quota: AVAILABLE_QUOTA })
  assert.equal(res.handled, false)
  assert.equal(res.targetId, null)
  assert.deepEqual(res.peak, PEAK_STATE)
})

test('decidePeakCodingRoute accepts injected now/time (fixed clock, no real time/network)', () => {
  // Monday 2026-12-21 10:00 Beijing is peak -> codex when quota is usable.
  let res = decidePeakCodingRoute({ text: PEAK_TEXT, now: bj('2026-12-21T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.peak.isPeak, true)
  assert.equal(res.handled, true)
  assert.equal(res.targetId, 'codex')
  assert.ok(res.reason.startsWith('自动路由：DeepSeek 峰期 + '), res.reason)

  // Saturday 2026-12-26 10:00 Beijing is valley -> deepseek.
  res = decidePeakCodingRoute({ text: PEAK_TEXT, now: bj('2026-12-26T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.peak.isPeak, false)
  assert.equal(res.targetId, 'deepseek')
  assert.equal(res.reason, '自动路由：DeepSeek 谷期 → DeepSeek')

  // Holiday Monday 2026-02-16 10:00 Beijing is valley -> deepseek; peak state's reason names the holiday.
  res = decidePeakCodingRoute({ text: PEAK_TEXT, now: bj('2026-02-16T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.peak.isPeak, false)
  assert.ok(res.peak.reason.includes('法定节假日'), res.peak.reason)
  assert.equal(res.targetId, 'deepseek')

  // Make-up Saturday 2026-02-14 10:00 Beijing stays valley -> deepseek.
  res = decidePeakCodingRoute({ text: PEAK_TEXT, now: bj('2026-02-14T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.peak.isPeak, false)
  assert.equal(res.targetId, 'deepseek')

  // `peak` may also be a Date/the state object; an injected `peak` wins over `now`.
  res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: bj('2026-12-21T10:00:00'), now: bj('2026-12-26T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.peak.isPeak, true)
  assert.equal(res.targetId, 'codex')
  res = decidePeakCodingRoute({ text: PEAK_TEXT, peak: PEAK_STATE, now: bj('2026-12-26T10:00:00'), quota: AVAILABLE_QUOTA })
  assert.equal(res.targetId, 'codex')

  // Complete, JSON-serializable decision with a fixed clock and no quota object.
  res = decidePeakCodingRoute({ text: UNKNOWN_TEXT, now: bj('2026-12-21T10:00:00') })
  assert.equal(res.handled, false)
  assert.equal(res.peak.isPeak, true)
  assert.equal(res.quotaAvailable, false)
  assert.equal(typeof res.quotaReason, 'string')
  assert.doesNotThrow(() => JSON.stringify(res))

  // Default export exposes the same functions.
  assert.equal(peakRouterDefault.getDeepSeekPeakState, getDeepSeekPeakState)
  assert.equal(peakRouterDefault.isDeepSeekPeak, isDeepSeekPeak)
  assert.equal(peakRouterDefault.classifyTaskDomain, classifyTaskDomain)
  assert.equal(peakRouterDefault.decidePeakCodingRoute, decidePeakCodingRoute)
})
