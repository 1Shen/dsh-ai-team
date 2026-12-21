import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  PERSONA_PROMPTS_VERSION,
  PERSONA_PROMPTS_UPDATED_AT,
  DEFAULT_TONE_MODE,
  ALLOWED_TONE_MODES,
  INJECTION_SPEC,
  FORCED_WORK_CONTEXTS,
  PERSONA_NICKNAMES,
  getBuiltinPersonaSeeds,
  defaultPersonaIdsForProvider,
  getPersonaPrompt,
  getPersonaLabel,
  getPersonaNickname,
  buildToneModeSection,
  getForcedWorkReason,
  isForcedWorkTask,
  resolveToneMode,
  normalizeToneMode,
} from '../group-personas.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DOC_PATH = path.join(HERE, 'persona-prompts.json')
const DOC = JSON.parse(fs.readFileSync(DOC_PATH, 'utf8'))

test('embedded persona prompts equal docs persona-prompts.json verbatim (4 systemPrompts, labels, injectionSpec, forcedWorkContexts)', () => {
  assert.equal(PERSONA_PROMPTS_VERSION, DOC.version)
  assert.equal(PERSONA_PROMPTS_UPDATED_AT, DOC.updatedAt)
  assert.equal(DEFAULT_TONE_MODE, 'work')
  assert.equal(DOC.defaultMode, 'work')
  assert.deepEqual([...ALLOWED_TONE_MODES], ['work', 'casual'])
  assert.equal(INJECTION_SPEC.sectionTitle, DOC.injectionSpec.sectionTitle)
  assert.equal(INJECTION_SPEC.sectionTitle, '【语气模式】')
  assert.equal(INJECTION_SPEC.priorityNote, DOC.injectionSpec.priorityNote)
  // P0 prompt trim: wording/version strictly pinned; only the orchestration
  // note was removed, the four systemPrompt bodies stay verbatim (v4 vocab).
  assert.equal(PERSONA_PROMPTS_VERSION, '1.0.1')
  assert.equal(PERSONA_PROMPTS_UPDATED_AT, '2026-12-20')
  assert.equal(DOC.version, '1.0.1')
  assert.equal(DOC.updatedAt, '2026-12-20')
  assert.equal(
    INJECTION_SPEC.priorityNote,
    '仅调节表达风格，绝不覆盖任务指令、事实准确性、格式要求、审批语义与安全边界。',
  )
  assert.equal(INJECTION_SPEC.priorityNote.includes('编排层'), false)
  assert.equal(INJECTION_SPEC.priorityNote.includes('forcedWorkContexts'), false)
  assert.deepEqual([...FORCED_WORK_CONTEXTS], DOC.forcedWorkContexts.filter(c => c !== 'preflight'))
  assert.equal(PERSONA_NICKNAMES.deepseek, DOC.deepseek.nickname)
  assert.equal(PERSONA_NICKNAMES.gemini, DOC.gemini.nickname)
  assert.equal(getPersonaNickname('deepseek'), '大肥鱼')
  assert.equal(getPersonaNickname('gemini'), '哈基米')
  const prompts = {}
  for (const provider of ['deepseek', 'gemini']) {
    for (const mode of ['work', 'casual']) {
      const expected = DOC[provider][mode].systemPrompt
      const actual = getPersonaPrompt(provider, mode)
      assert.equal(actual, expected, provider + '.' + mode + '.systemPrompt must be verbatim')
      assert.equal(Buffer.byteLength(actual, 'utf8'), Buffer.byteLength(expected, 'utf8'))
      assert.ok(actual.length > 100)
      assert.equal(getPersonaLabel(provider, mode), DOC[provider][mode].label)
      prompts[provider + '.' + mode] = actual
    }
  }
  // The four prompts are distinct (so "contains the right one / not the others" tests are meaningful).
  assert.equal(new Set(Object.values(prompts)).size, 4)
  // Unknown mode falls back to work; unknown provider throws a coded error.
  assert.equal(getPersonaPrompt('deepseek', 'nonsense'), prompts['deepseek.work'])
  assert.equal(getPersonaPrompt('gemini'), prompts['gemini.work'])
  assert.throws(() => getPersonaPrompt('intranet', 'work'), e => e.code === 'UNKNOWN_PERSONA_PROVIDER')
  assert.throws(() => getPersonaLabel('openai', 'casual'), e => e.code === 'UNKNOWN_PERSONA_PROVIDER')
})

test('buildToneModeSection contains sectionTitle + the verbatim systemPrompt + priorityNote only', () => {
  const keys = ['deepseek.work', 'deepseek.casual', 'gemini.work', 'gemini.casual']
  const prompts = Object.fromEntries(keys.map(k => {
    const [provider, mode] = k.split('.')
    return [k, getPersonaPrompt(provider, mode)]
  }))
  for (const key of keys) {
    const [provider, mode] = key.split('.')
    const section = buildToneModeSection({ provider, mode })
    assert.equal(section, `【语气模式】\n${prompts[key]}\n优先级：${DOC.injectionSpec.priorityNote}`)
    assert.ok(section.startsWith('【语气模式】\n'))
    assert.ok(section.includes(prompts[key]))
    assert.ok(section.includes(DOC.injectionSpec.priorityNote))
    assert.equal(section.includes('编排层'), false, 'prompt must not carry orchestration notes')
    assert.equal(section.includes('forcedWorkContexts'), false, 'prompt must not carry internal context names')
    for (const other of keys) {
      if (other === key) continue
      assert.equal(section.includes(prompts[other]), false, key + ' section must not include ' + other + ' prompt')
    }
  }
  // Default mode = work.
  assert.equal(buildToneModeSection({ provider: 'gemini' }), `【语气模式】\n${prompts['gemini.work']}\n优先级：${DOC.injectionSpec.priorityNote}`)
  // The section is a short appendix, not the whole persona JSON.
  assert.equal(buildToneModeSection({ provider: 'deepseek', mode: 'work' }).includes('styleTags'), false)
  assert.equal(buildToneModeSection({ provider: 'deepseek', mode: 'work' }).includes('examples'), false)
})

test('isForcedWorkTask/getForcedWorkReason: conservative force-work keywords, real casual sentence stays casual', () => {
  const CASUAL_SENTENCE = '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单'
  assert.equal(isForcedWorkTask(CASUAL_SENTENCE), false)
  assert.deepEqual(getForcedWorkReason(CASUAL_SENTENCE), { forced: false, reason: null, matched: null })
  for (const text of [
    '陪我聊聊天', '帮我整理一下思路', '这个设计怎么样', '有什么建议吗', '列个清单给我', '方案 A 和 B 哪个好',
    '随便说说', '', '   ', null, undefined,
  ]) {
    assert.equal(isForcedWorkTask(text), false, 'must not force work for: ' + String(text))
  }
  const external = ['对外文档', '对外报告', '对外发布', '正式文档', '正式报告', '对外说明', '交付文档', '可直接对外', '发给客户', '发给外部', '给别人看', '发出去', 'PRD', '技术方案', '方案评审', '需求文档', '正式邮件', '正式方案', '报告', '文档', '邮件']
  for (const kw of external) {
    const r = getForcedWorkReason('请帮我弄一个' + kw + '吧')
    assert.equal(r.forced, true, 'expected force-work for ' + kw)
    assert.equal(r.reason, 'external_deliverable', kw + ' → external_deliverable')
    assert.equal(r.matched, kw)
    assert.equal(isForcedWorkTask('请帮我弄一个' + kw + '吧'), true)
  }
  const code = ['写代码', '代码实现', '代码评审', '评审', '脚本', '调试', '排障', '实现', '部署']
  for (const kw of code) {
    const r = getForcedWorkReason('帮我' + kw + '这件事')
    assert.equal(r.forced, true, 'expected force-work for ' + kw)
    assert.equal(r.reason, 'code_and_review', kw + ' → code_and_review')
    assert.equal(r.matched, kw)
  }
  // Case-insensitive Latin keywords.
  assert.equal(isForcedWorkTask('please draft a prd for this'), true)
  assert.equal(getForcedWorkReason('请写个 prd').matched, 'PRD')
  // Real delivery wording from the request.
  for (const t of ['写代码', '对外文档', '评审', '正式报告', '发出去']) {
    assert.equal(isForcedWorkTask('这轮请处理' + t), true, t + ' must force work')
  }
})

test('resolveToneMode: work/casual/forced-work matrix', () => {
  const ds = { id: 'deepseek', provider: 'deepseek', defaultChannel: 'local' }
  const dsIntra = { id: 'deepseek', provider: 'deepseek', defaultChannel: 'intranet' }
  const gem = { id: 'gemini', provider: 'gemini', defaultChannel: 'agy' }
  const CASUAL_SENTENCE = '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单'
  const workG = { toneMode: 'work' }
  const casualG = { toneMode: 'casual' }
  const plainG = {} // missing/invalid → work

  // --- work mode (default) ---
  for (const [group, member, channel] of [[workG, ds, 'local'], [workG, gem, 'agy'], [plainG, ds, 'local'], [{ toneMode: 'bogus' }, gem, 'agy']]) {
    const r = resolveToneMode({ group, member, channel, context: 'member', taskText: CASUAL_SENTENCE })
    assert.equal(r.mode, 'work')
    assert.equal(r.provider, member.provider)
    assert.equal(r.label, getPersonaLabel(member.provider, 'work'))
    assert.equal(r.forcedReason, undefined)
  }

  // --- casual mode: deepseek local → deepseek.casual; gemini agy/local → gemini.casual ---
  let r = resolveToneMode({ group: casualG, member: ds, channel: 'local', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'casual')
  assert.equal(r.provider, 'deepseek')
  assert.equal(r.label, '大肥鱼 · 闲聊模式')
  assert.equal(r.forcedReason, undefined)
  for (const channel of ['agy', 'local']) {
    r = resolveToneMode({ group: casualG, member: gem, channel, context: 'member', taskText: CASUAL_SENTENCE })
    assert.equal(r.mode, 'casual', 'gemini channel ' + channel + ' → casual')
    assert.equal(r.provider, 'gemini')
    assert.equal(r.label, '哈基米 · 闲聊模式')
  }
  // Gemini defaultChannel 'agy' with channel omitted still casual.
  r = resolveToneMode({ group: casualG, member: gem, context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'casual')

  // --- DeepSeek intranet channel always work, even in casual groups ---
  r = resolveToneMode({ group: casualG, member: ds, channel: 'intranet', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'intranet_channel')
  assert.equal(r.label, '大肥鱼 · 工作模式')
  r = resolveToneMode({ group: casualG, member: dsIntra, context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'intranet_channel')

  // --- synthesis always work (DeepSeek work prompt), even in casual groups ---
  r = resolveToneMode({ group: casualG, member: ds, channel: 'local', context: 'synthesis', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'synthesis')

  // --- approval/error/system/cancel context → work ---
  for (const context of ['approval', 'error', 'cancel', 'system', 'approval_and_error']) {
    r = resolveToneMode({ group: casualG, member: ds, channel: 'local', context, taskText: CASUAL_SENTENCE })
    assert.equal(r.mode, 'work', 'context ' + context + ' must be work')
    assert.equal(r.forcedReason, 'approval_and_error')
  }

  // --- casual + conservative force-work keywords → work with reason ---
  for (const [text, reason] of [['写代码', 'code_and_review'], ['对外文档', 'external_deliverable'], ['评审', 'code_and_review'], ['正式报告', 'external_deliverable'], ['发出去', 'external_deliverable']]) {
    for (const [member, channel] of [[ds, 'local'], [gem, 'agy']]) {
      r = resolveToneMode({ group: casualG, member, channel, context: 'member', taskText: '请帮我处理：' + text })
      assert.equal(r.mode, 'work', text + ' should force work for ' + member.provider)
      assert.equal(r.forcedReason, reason)
      assert.equal(r.label, getPersonaLabel(member.provider, 'work'))
    }
  }
  // The forced-work keywords do not leak into non-casual / plain chat decisions.
  r = resolveToneMode({ group: casualG, member: ds, channel: 'local', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'casual')

  // --- unknown provider / weird channel → safe work default ---
  r = resolveToneMode({ group: casualG, member: { provider: 'intranet' }, channel: 'local', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'unsupported_provider')
  r = resolveToneMode({ group: casualG, member: undefined, channel: 'local', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'unsupported_provider')
  r = resolveToneMode({ group: casualG, member: ds, channel: 'weird', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'unsupported_channel')

  // normalizeToneMode helper.
  assert.equal(normalizeToneMode('casual'), 'casual')
  assert.equal(normalizeToneMode('work'), 'work')
  assert.equal(normalizeToneMode(undefined), 'work')
  assert.equal(normalizeToneMode('CASUAL'), 'work')
})

test('codex persona: nickname gpt, two builtin seeds, defaults and verbatim legacy prompts; resolveToneMode supports channel codex', () => {
  // Nickname / labels.
  assert.equal(PERSONA_NICKNAMES.codex, 'gpt')
  assert.equal(getPersonaNickname('codex'), 'gpt')
  assert.equal(getPersonaLabel('codex', 'work'), 'ChatGPT · 工作模式')
  assert.equal(getPersonaLabel('codex', 'casual'), 'gpt · 闲聊模式')
  assert.equal(PERSONA_NICKNAMES.deepseek, '大肥鱼')
  assert.equal(PERSONA_NICKNAMES.gemini, '哈基米')

  // Two complete, distinct Chinese system prompts.
  const work = getPersonaPrompt('codex', 'work')
  const casual = getPersonaPrompt('codex', 'casual')
  assert.ok(work.length > 100)
  assert.ok(casual.length > 100)
  assert.notEqual(work, casual)
  assert.ok(work.includes('ChatGPT') && work.includes('员工中心'), work)
  assert.ok(work.includes('编码') && work.includes('调试') && work.includes('交付'), work)
  assert.ok(casual.includes('gpt') && casual.includes('日常') && casual.includes('汉语'), casual)
  assert.ok(casual.includes('代码') && casual.includes('文档'), casual)
  for (const provider of ['deepseek', 'gemini']) {
    for (const mode of ['work', 'casual']) {
      assert.notEqual(work, getPersonaPrompt(provider, mode), 'codex work must differ from ' + provider + '.' + mode)
      assert.notEqual(casual, getPersonaPrompt(provider, mode), 'codex casual must differ from ' + provider + '.' + mode)
    }
  }
  // Default mode and unknown mode fallback to work.
  assert.equal(getPersonaPrompt('codex'), work)
  assert.equal(getPersonaPrompt('codex', 'nonsense'), work)
  // The injection section stays sectionTitle + prompt + priorityNote only.
  assert.equal(
    buildToneModeSection({ provider: 'codex', mode: 'casual' }),
    `【语气模式】\n${casual}\n优先级：${DOC.injectionSpec.priorityNote}`,
  )
  assert.equal(buildToneModeSection({ provider: 'codex', mode: 'casual' }).includes(work), false)

  // The four legacy DeepSeek/Gemini prompts are still byte-for-byte the v4 JSON values.
  for (const provider of ['deepseek', 'gemini']) {
    for (const mode of ['work', 'casual']) {
      assert.equal(getPersonaPrompt(provider, mode), DOC[provider][mode].systemPrompt, provider + '.' + mode + ' must stay verbatim')
      assert.equal(getPersonaLabel(provider, mode), DOC[provider][mode].label)
    }
  }

  // Builtin seeds.
  const seeds = getBuiltinPersonaSeeds()
  assert.equal(seeds.filter(p => p.id.startsWith('codex-')).length, 2)
  const workSeed = seeds.find(p => p.id === 'codex-work')
  assert.ok(workSeed)
  assert.equal(workSeed.name, 'ChatGPT · 工作模式')
  assert.equal(workSeed.nickname, 'gpt')
  assert.equal(workSeed.toneMode, 'work')
  assert.equal(workSeed.systemPrompt, work)
  assert.equal(workSeed.builtin, true)
  assert.equal(workSeed.enabled, true)
  const casualSeed = seeds.find(p => p.id === 'codex-casual')
  assert.ok(casualSeed)
  assert.equal(casualSeed.name, 'gpt · 闲聊模式')
  assert.equal(casualSeed.nickname, 'gpt')
  assert.equal(casualSeed.toneMode, 'casual')
  assert.equal(casualSeed.systemPrompt, casual)
  assert.equal(casualSeed.builtin, true)
  assert.equal(casualSeed.enabled, true)
  // Legacy seeds and defaults remain unchanged.
  for (const id of ['deepseek-work', 'deepseek-casual', 'gemini-work', 'gemini-casual', 'generic-work', 'generic-casual']) {
    assert.ok(seeds.some(p => p.id === id), 'legacy builtin seed kept: ' + id)
  }
  assert.deepEqual(defaultPersonaIdsForProvider('codex'), { work: 'codex-work', casual: 'codex-casual' })
  assert.deepEqual(defaultPersonaIdsForProvider('deepseek'), { work: 'deepseek-work', casual: 'deepseek-casual' })
  assert.deepEqual(defaultPersonaIdsForProvider('gemini'), { work: 'gemini-work', casual: 'gemini-casual' })
  assert.deepEqual(defaultPersonaIdsForProvider('unknown-provider'), { work: 'generic-work', casual: 'generic-casual' })

  // resolveToneMode: codex is supported; casual is allowed only on channel 'codex'.
  const cx = { id: 'codex', provider: 'codex', defaultChannel: 'codex' }
  const casualG = { toneMode: 'casual' }
  const workG = { toneMode: 'work' }
  const CASUAL_SENTENCE = '今天有点累，想摸会儿鱼，有什么轻松点的建议？别列清单'
  let r = resolveToneMode({ group: workG, member: cx, channel: 'codex', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.provider, 'codex')
  assert.equal(r.label, 'ChatGPT · 工作模式')
  assert.equal(r.forcedReason, undefined)
  r = resolveToneMode({ group: casualG, member: cx, channel: 'codex', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'casual')
  assert.equal(r.provider, 'codex')
  assert.equal(r.label, 'gpt · 闲聊模式')
  assert.equal(r.forcedReason, undefined)
  // Channel omitted -> member.defaultChannel ('codex') is used and casual works.
  r = resolveToneMode({ group: casualG, member: cx, context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'casual')
  assert.equal(r.label, 'gpt · 闲聊模式')
  // Any other channel forces work (same rule as existing providers).
  for (const channel of ['local', 'agy', 'intranet', 'weird']) {
    r = resolveToneMode({ group: casualG, member: cx, channel, context: 'member', taskText: CASUAL_SENTENCE })
    assert.equal(r.mode, 'work', 'codex channel ' + channel + ' must force work')
    assert.equal(r.forcedReason, channel === 'intranet' ? 'intranet_channel' : 'unsupported_channel')
    assert.equal(r.label, 'ChatGPT · 工作模式')
  }
  // Synthesis / approval / error / cancel / system contexts always force work.
  for (const [context, expected] of [['synthesis', 'synthesis'], ['approval', 'approval_and_error'], ['error', 'approval_and_error'], ['cancel', 'approval_and_error'], ['system', 'approval_and_error'], ['approval_and_error', 'approval_and_error']]) {
    r = resolveToneMode({ group: casualG, member: cx, channel: 'codex', context, taskText: CASUAL_SENTENCE })
    assert.equal(r.mode, 'work', 'context ' + context + ' must be work')
    assert.equal(r.forcedReason, expected)
    assert.equal(r.label, 'ChatGPT · 工作模式')
  }
  // Conservative force-work keywords switch codex casual to work tone as well.
  for (const [text, reason] of [['写代码', 'code_and_review'], ['评审', 'code_and_review'], ['对外文档', 'external_deliverable'], ['正式报告', 'external_deliverable']]) {
    r = resolveToneMode({ group: casualG, member: cx, channel: 'codex', context: 'member', taskText: '请帮我处理：' + text })
    assert.equal(r.mode, 'work', text + ' must force work for codex')
    assert.equal(r.forcedReason, reason)
    assert.equal(r.label, 'ChatGPT · 工作模式')
  }
  // Unknown provider is still rejected as before.
  r = resolveToneMode({ group: casualG, member: { provider: 'intranet' }, channel: 'local', context: 'member', taskText: CASUAL_SENTENCE })
  assert.equal(r.mode, 'work')
  assert.equal(r.forcedReason, 'unsupported_provider')
})
