// v17 Phase A: deterministic, zero-model-call layered context assembly and
// local turn cards. Pure functions only: no store / adapter / network access.
//
// Layers (see DESIGN.md section 7.4):
//   L0 hot window: the latest 1-2 completed turns as original messages,
//     1000 chars per message, independent budget 3000 chars, explicit
//     truncation markers.
//   L1 older cards: the next older 3-8 turns as local turn cards, per-member
//     summary <= 200 chars, independent budget 2000 chars.
//   Explicit cited originals + conservative deterministic auto-expansion of
//     older message snippets, independent budget 4000 chars.
// Older content is never injected. Same-turn parallel members still do not
// see each other's current-round replies.

export const CONTEXT_LIMITS = Object.freeze({
  hotMaxTurns: 2,
  hotMaxMessageChars: 1000,
  hotBudgetChars: 3000,
  cardMaxTurns: 6,
  cardBudgetChars: 2000,
  cardMemberSummaryChars: 200,
  quoteBudgetChars: 4000,
  quoteMaxExplicit: 8,
  autoExpandMaxMessages: 2,
  autoSnippetChars: 800,
})

export const FINAL_RUN_STATUSES = new Set(['done', 'partial', 'failed', 'cancelled'])
export const TRUNCATED_MARKER = '…（原文较长已截断，可展开原文）'

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function isSynthesisMessage(msg) {
  return !!(msg && typeof msg.roleName === 'string' && /·整合$/.test(msg.roleName))
}

export function clipTextWithMarker(text, maxChars, marker = TRUNCATED_MARKER) {
  const s = typeof text === 'string' ? text : String(text ?? '')
  if (!Number.isFinite(maxChars) || maxChars <= 0) return { text: '', truncated: s.length > 0, originalLength: s.length }
  if (s.length <= maxChars) return { text: s, truncated: false, originalLength: s.length }
  if (maxChars <= marker.length + 1) return { text: s.slice(0, Math.max(0, maxChars)), truncated: true, originalLength: s.length }
  return { text: s.slice(0, maxChars - marker.length) + marker, truncated: true, originalLength: s.length }
}

function stripMarkdownLine(line) {
  let s = String(line || '').trim()
  if (!s) return ''
  if (/^```/.test(s)) return ''
  if (/^[-*_]{3,}$/.test(s)) return ''
  s = s.replace(/^#{1,6}\s*/, '').replace(/^>\s?/, '')
  s = s.replace(/^([-*+]|\d+[.)])\s+/, '')
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1')
  s = s.replace(/`([^`]*)`/g, '$1')
  s = s.replace(/\s+/g, ' ').trim()
  return s
}

/**
 * Local extractive summary: strip markdown noise, take the leading
 * conclusion-first content, trim to maxChars. No semantic rewriting.
 */
export function extractLocalSummary(text, maxChars = CONTEXT_LIMITS.cardMemberSummaryChars) {
  const raw = typeof text === 'string' ? text : String(text ?? '')
  if (!raw.trim()) return { summary: '', truncated: false }
  let inFence = false
  const parts = []
  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (/^```/.test(line.trim())) { inFence = !inFence; continue }
    if (inFence) continue
    const clean = stripMarkdownLine(line)
    if (!clean) continue
    // Skip short heading-only lines like "结论" / "方案" when more prose follows.
    parts.push(clean)
    if (parts.join(' ').length > maxChars * 2) break
  }
  let joined = parts.join(' ').replace(/\s+/g, ' ').trim()
  if (!joined) joined = raw.replace(/\s+/g, ' ').trim()
  const clipped = clipTextWithMarker(joined, maxChars, '…')
  return { summary: clipped.text, truncated: clipped.truncated || raw.length > joined.length && joined.length >= maxChars }
}

export function extractCodeHints(text) {
  const raw = typeof text === 'string' ? text : String(text ?? '')
  const out = []
  const seen = new Set()
  const add = (rawToken) => {
    const token = String(rawToken || '').trim().replace(/[，。；：、）)】\]"'`]$/, '')
    if (token.length < 2 || token.length > 120) return
    const key = token.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    out.push(token)
  }
  for (const m of raw.matchAll(/`([^`\n]{2,120})`/g)) add(m[1])
  for (const m of raw.matchAll(/https?:\/\/[^\s<>"'`]+/gi)) add(m[0])
  for (const m of raw.matchAll(/\b[A-Za-z]:\\[^\s<>"'`]+/g)) add(m[0])
  for (const m of raw.matchAll(/\b[A-Za-z0-9_.-]+[\/\\][A-Za-z0-9_./\\-]+/g)) add(m[0])
  for (const m of raw.matchAll(/\b[A-Z][A-Z0-9_]{2,}\b/g)) add(m[0])
  return out.slice(0, 5)
}

function messageLabel(msg) {
  if (!msg) return '成员'
  if (msg.handoffRecord) return '成员交接 · 来自 ' + msg.handoffRecord.from
  if (msg.role === 'user') return '用户'
  return msg.displayName || msg.roleName || msg.memberId || '成员'
}

function runMemberMessages(messages, runId) {
  return messages.filter(m => m && m.role === 'member' && m.runId === runId)
}

function buildCardForRun(run, messages) {
  if (!run || !FINAL_RUN_STATUSES.has(run.status)) return null
  const userMsg = messages.find(m => m && m.id === run.userMessageId) || null
  const runMsgs = runMemberMessages(messages, run.id)
  const memberResults = Array.isArray(run.members) ? run.members : []
  const members = []
  const usedMessageIds = new Set()
  for (const m of memberResults) {
    if (!m || !m.memberId) continue
    const memberMsg = runMsgs.filter(mm => mm && mm.memberId === m.memberId && !isSynthesisMessage(mm)
      && (!m.channel || !mm.channel || mm.channel === m.channel)).slice(-1)[0] || null
    if (memberMsg && memberMsg.id) usedMessageIds.add(memberMsg.id)
    const text = memberMsg && typeof memberMsg.text === 'string' ? memberMsg.text : (typeof m.text === 'string' ? m.text : '')
    const status = typeof m.status === 'string' ? m.status : (memberMsg ? 'done' : 'unknown')
    const sum = extractLocalSummary(text, CONTEXT_LIMITS.cardMemberSummaryChars)
    const entry = {
      memberId: m.memberId,
      displayName: memberMsg?.displayName || m.displayName || m.memberId,
      roleName: memberMsg?.roleName || m.roleName || '',
      channel: m.channel || memberMsg?.channel || '',
      status,
      messageId: memberMsg?.id || null,
      textLength: text.length,
      localSummary: sum.summary,
      summaryTruncated: sum.truncated === true,
    }
    const hints = extractCodeHints(text)
    if (hints.length) entry.codeHints = hints
    if ((status === 'failed' || status === 'cancelled') && typeof m.error === 'string' && m.error.trim()) {
      entry.errorExcerpt = clipTextWithMarker(m.error.replace(/\s+/g, ' ').trim(), 120, '…').text
    }
    members.push(entry)
  }
  // Include synthesis info: roleName ending ·整合 or run.synthesis metadata.
  let synthMsg = runMsgs.filter(mm => isSynthesisMessage(mm)).slice(-1)[0] || null
  if (!synthMsg && run.synthesis && run.synthesis.status === 'done' && typeof run.synthesis.text === 'string') {
    // Older test fixtures may store synthesis text only on the run.
    synthMsg = { id: null, text: run.synthesis.text, roleName: run.synthesis.roleName || '', displayName: run.synthesis.executorName || '', channel: run.synthesis.channel || '' }
  }
  let synthesisRef = null
  const synthStatus = run.synthesis && typeof run.synthesis.status === 'string' ? run.synthesis.status : (synthMsg ? 'done' : 'none')
  if (synthMsg || (synthStatus && synthStatus !== 'none')) {
    const text = typeof synthMsg?.text === 'string' ? synthMsg.text : (typeof run.synthesis?.text === 'string' ? run.synthesis.text : '')
    const sum = extractLocalSummary(text, CONTEXT_LIMITS.cardMemberSummaryChars)
    synthesisRef = {
      status: synthStatus,
      messageId: synthMsg?.id || null,
      displayName: synthMsg?.displayName || run.synthesis?.executorName || '',
      roleName: synthMsg?.roleName || run.synthesis?.roleName || '',
      channel: synthMsg?.channel || run.synthesis?.channel || '',
      textLength: text.length,
      localSummary: sum.summary,
      summaryTruncated: sum.truncated === true,
    }
    const hints = extractCodeHints(text)
    if (hints.length) synthesisRef.codeHints = hints
  }
  const userTextRaw = userMsg && typeof userMsg.text === 'string' ? userMsg.text : (typeof run.text === 'string' ? run.text : '')
  const userModelText = userMsg && typeof userMsg.modelText === 'string' && userMsg.modelText ? userMsg.modelText : (typeof run.modelText === 'string' && run.modelText ? run.modelText : userTextRaw)
  const userExcerpt = clipTextWithMarker(userModelText.replace(/\s+/g, ' ').trim(), 160, '…').text
  const synthesisMessageId = synthesisRef && synthesisRef.status === 'done' ? synthesisRef.messageId : null
  const lastDoneMember = members.filter(m => m.status === 'done' && m.messageId).slice(-1)[0]
  return {
    turnId: run.id,
    runId: run.id,
    userMessageId: userMsg?.id || run.userMessageId || '',
    userOriginalRef: userMsg?.id || run.userMessageId || '',
    ...(run.origin === 'auto-handoff' || run.origin === 'manual-handoff'
      ? { origin: run.origin, fromMemberId: run.handoffChain?.fromMemberId, handoffExcerpt: userExcerpt }
      : { userModelTextExcerpt: userExcerpt }),
    status: run.status,
    called: Array.isArray(run.called) ? run.called.slice() : [],
    members,
    finalMessageId: synthesisMessageId || (lastDoneMember ? lastDoneMember.messageId : null),
    synthesisRef,
    modelSummary: null,
    createdAt: run.createdAt || null,
    finishedAt: run.finishedAt || null,
  }
}

/** Build local turn cards for every finished run, in chronological order. */
export function buildTurnCardsFromData({ messages = [], runs = [] } = {}) {
  const list = Array.isArray(messages) ? messages : []
  const out = []
  for (const run of Array.isArray(runs) ? runs : []) {
    const card = buildCardForRun(run, list)
    if (card) out.push(card)
  }
  return out
}

export function formatTurnCard(card) {
  if (!card || typeof card !== 'object') return ''
  const lines = []
  const task = card.handoffExcerpt !== undefined
    ? '成员交接 · 来自 ' + (card.fromMemberId || '成员') + '：' + card.handoffExcerpt
    : '用户：' + (card.userModelTextExcerpt || '（无文本）')
  lines.push(`- 回合 ${card.turnId}（${card.status}）｜${task}`)
  for (const m of Array.isArray(card.members) ? card.members : []) {
    const label = `${m.displayName || m.memberId || '成员'}${m.channel ? '·' + m.channel : ''}`
    const body = m.localSummary ? m.localSummary : ((m.status === 'failed' || m.status === 'cancelled') ? `（${m.status}）` : '（无文本）')
    const meta = m.textLength ? `〔原文 ${m.textLength} 字，消息 ${m.messageId || '—'}〕` : ''
    lines.push(`  · ${label}（${m.status}）：${body}${meta}`)
  }
  if (card.synthesisRef && (card.synthesisRef.localSummary || card.synthesisRef.status === 'done')) {
    const s = card.synthesisRef
    const label = s.roleName || s.displayName || '整合'
    const meta = s.textLength ? `〔原文 ${s.textLength} 字，消息 ${s.messageId || '—'}〕` : ''
    lines.push(`  · ${label}（${s.status || 'done'}）：${s.localSummary || '（无文本）'}${meta}`)
  }
  return lines.join('\n')
}

/**
 * Extract conservative lookup identifiers from the current task text.
 * Plain capitalized words / names are NOT identifiers: remove @mentions and
 * member display names first; unquoted words need a path/extension/underscore/
 * digit/all-caps code or a lower-camel identifier (contextTrace). Backticked
 * tokens, URLs, paths and r-* turn ids remain explicit/intentional lookups.
 */
export function extractLookupTerms(taskText, memberNames = []) {
  let text = typeof taskText === 'string' ? taskText : ''
  // 1) Drop @mentions (including @all / Chinese names) and member display names.
  text = text.replace(/@[A-Za-z0-9_\-\u4e00-\u9fff]+/g, ' ')
  const names = new Set(['DeepSeek', 'Gemini', 'ChatGPT', 'gpt', 'Codex'])
  for (const name of Array.isArray(memberNames) ? memberNames : []) {
    if (typeof name === 'string' && name.trim().length >= 2) names.add(name.trim())
  }
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    try { text = text.replace(new RegExp(escaped, 'gi'), ' ') } catch { /* ignore malformed name */ }
  }
  const isDistinctive = (t) => {
    if (t.includes('/') || t.includes('\\')) return true // path / URL fragment
    if (t.includes('_')) return true // snake_case / error code
    if (/\.[A-Za-z][A-Za-z0-9]{0,7}$/.test(t)) return true // file extension / version dot
    if (/\d/.test(t)) return true // version / numbered identifier
    if (/^[A-Z][A-Z0-9]{2,}$/.test(t)) return true // 3+ char all-caps code (ERR, ERROR)
    if (/^[a-z][A-Za-z0-9]*$/.test(t) && /[A-Z]/.test(t.slice(1)) && /[a-z]/.test(t)) return true // lowerCamelCase (contextTrace)
    return false
  }
  const terms = []
  const seen = new Set()
  const add = (raw, force = false) => {
    let t = String(raw || '').trim().replace(/^[("'“‘「]+|[)"'”’」.,，。；;：:]+$/g, '')
    if (!t || t.length < 2 || t.length > 120) return
    if (!force && !isDistinctive(t)) return
    const key = t.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    terms.push(t)
  }
  for (const m of text.matchAll(/`([^`\n]{2,120})`/g)) add(m[1], true)
  for (const m of text.matchAll(/https?:\/\/[^\s<>"'`]+/gi)) add(m[0], true)
  for (const m of text.matchAll(/\b[A-Za-z]:\\[^\s<>"'`]+/g)) add(m[0], true)
  for (const m of text.matchAll(/\b[A-Za-z0-9_.-]+[\/\\][A-Za-z0-9_./\\-]+/g)) add(m[0], true)
  for (const m of text.matchAll(/\b[A-Za-z][A-Za-z0-9_.-]{2,}\b/g)) add(m[0], false)
  for (const m of text.matchAll(/\br-[a-z0-9]{4,32}\b/g)) add(m[0], true)
  // Drop tokens that are merely a suffix/part of an already extracted path or
  // URL (e.g. "b.js" inside "src/a/b.js").
  const filtered = terms.filter(t => !terms.some(other => other !== t
    && /[\/\\]/.test(other) && other.toLowerCase().includes(t.toLowerCase())))
  filtered.sort((a, b) => b.length - a.length)
  return filtered.slice(0, 12)
}

function sanitizeCitedIds(raw) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (const v of raw) {
    if (typeof v !== 'string') continue
    const id = v.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
    if (out.length >= CONTEXT_LIMITS.quoteMaxExplicit) break
  }
  return out
}

function autoSnippet(text, term, maxChars) {
  const s = typeof text === 'string' ? text : ''
  const idx = s.toLowerCase().indexOf(String(term || '').toLowerCase())
  if (idx < 0) return null
  const start = Math.max(0, idx - 120)
  const end = Math.min(s.length, start + Math.max(80, maxChars))
  let snippet = s.slice(start, end).replace(/\s+/g, ' ').trim()
  if (start > 0) snippet = '…' + snippet
  if (end < s.length) snippet = snippet + '…'
  return snippet
}

/**
 * Assemble the recent-chat context section + its trace.
 * Returns { text, trace } where trace is the shared recent/expanded part
 * (callers merge it with per-member memory/profile trace).
 */
export function buildLayeredRecentContext({
  messages = [], runs = [], excludeMessageId = null, currentRunId = null,
  taskText = '', quotedMessageIds = [], memberNames = [],
} = {}) {
  const list = Array.isArray(messages) ? messages : []
  const msgById = new Map(list.filter(m => m && m.id).map(m => [m.id, m]))
  const currentId = typeof currentRunId === 'string' && currentRunId ? currentRunId : null
  const excludeId = typeof excludeMessageId === 'string' && excludeMessageId ? excludeMessageId : null
  const allCards = buildTurnCardsFromData({ messages: list, runs })
  const completedRuns = (Array.isArray(runs) ? runs : []).filter(r => r && FINAL_RUN_STATUSES.has(r.status) && r.id !== currentId && r.id !== excludeId)
  const validCompletedIds = new Set(completedRuns.map(r => r.id))
  const completedCards = allCards.filter(c => c && validCompletedIds.has(c.turnId))
  const completedRunsById = new Map(completedRuns.map(r => [r.id, r]))

  const citedIds = sanitizeCitedIds(quotedMessageIds).filter(id => id !== excludeId)
  const citedMessages = []
  for (const id of citedIds) {
    const m = msgById.get(id)
    if (!m || m.role === 'system') continue
    if (m.id === excludeId) continue
    citedMessages.push(m)
  }
  const citedSet = new Set(citedMessages.map(m => m.id))

  // --- L0 hot window: last 1-2 completed turns, original text. Legacy rooms
  // with no finished runs fall back to their recent messages as L0.
  let hotRunIds = []
  let rawCandidates = []
  if (completedRuns.length > 0) {
    const hotRuns = completedRuns.slice(-CONTEXT_LIMITS.hotMaxTurns)
    hotRunIds = hotRuns.map(r => r.id)
    for (const run of hotRuns) {
      const userMsg = list.find(m => m && m.id === run.userMessageId)
      if (userMsg) rawCandidates.push(userMsg)
      for (const m of list) {
        if (!m || m.runId !== run.id) continue
        if (!m.handoffRecord && m.role !== 'member' && m.role !== 'user') continue
        if (userMsg && m.id === userMsg.id) continue
        rawCandidates.push(m)
      }
    }
  } else {
    rawCandidates = list.filter(m => m && (m.role === 'user' || m.role === 'member'))
  }
  rawCandidates = rawCandidates.filter(m => m && m.id && m.id !== excludeId && (m.handoffRecord || m.role !== 'system')
    && !citedSet.has(m.id) && typeof m.text === 'string' && m.text.trim())
  const seenMsgIds = new Set()
  rawCandidates = rawCandidates.filter(m => { if (seenMsgIds.has(m.id)) return false; seenMsgIds.add(m.id); return true })

  let hotUsed = 0
  const hotSelected = []
  let hotOmitted = 0
  for (let i = rawCandidates.length - 1; i >= 0; i--) {
    const m = rawCandidates[i]
    const who = messageLabel(m)
    const prefix = `- ${who}：`
    const remaining = CONTEXT_LIMITS.hotBudgetChars - hotUsed - (hotSelected.length ? 1 : 0)
    if (remaining <= prefix.length + 8) { hotOmitted = i + 1; break }
    const perMsg = Math.min(CONTEXT_LIMITS.hotMaxMessageChars, remaining - prefix.length)
    const clipped = clipTextWithMarker(m.text.replace(/\r\n?/g, '\n').trim(), perMsg, TRUNCATED_MARKER)
    if (!clipped.text) { hotOmitted++; continue }
    const line = prefix + clipped.text
    hotSelected.push({ id: m.id, line, truncated: clipped.truncated, originalLength: clipped.originalLength })
    hotUsed += line.length + (hotSelected.length > 1 ? 1 : 0)
    if (clipped.truncated) hotUsed = Math.min(CONTEXT_LIMITS.hotBudgetChars, hotUsed)
  }
  hotSelected.reverse()
  const hotLines = hotSelected.map(x => x.line)
  const hotMessageIds = hotSelected.map(x => x.id)
  const hotTruncatedIds = hotSelected.filter(x => x.truncated).map(x => x.id)
  const hotChars = hotLines.join('\n').length

  // --- L1 older turn cards: turns 3-8 from newest, independent budget.
  const hotSet = new Set(hotRunIds)
  const olderCardsAll = completedCards.filter(c => !hotSet.has(c.turnId))
  // latest 6 older turns (turns 3-8 counting from newest completed turn)
  const candidateCards = olderCardsAll.slice(-CONTEXT_LIMITS.cardMaxTurns)
  const cardsOmitted = olderCardsAll.length - candidateCards.length
  let cardsUsed = 0
  let cardsOmittedByBudget = 0
  const selectedCardBlocks = []
  for (let i = candidateCards.length - 1; i >= 0; i--) {
    const card = candidateCards[i]
    const block = formatTurnCard(card)
    if (!block) continue
    const addLen = (selectedCardBlocks.length ? 1 : 0) + block.length
    if (cardsUsed + addLen > CONTEXT_LIMITS.cardBudgetChars) { cardsOmittedByBudget = i + 1; break }
    selectedCardBlocks.push({ id: card.turnId, block })
    cardsUsed += addLen
  }
  selectedCardBlocks.reverse()
  const cardTurnIds = selectedCardBlocks.map(x => x.id)
  const cardBlocks = selectedCardBlocks.map(x => x.block)
  const cardsChars = cardBlocks.join('\n').length

  // --- Expanded originals (explicit citations first, then conservative auto).
  let quoteUsed = 0
  const quoteLines = []
  const expandedTrace = []
  const addExpanded = (msg, reason, term) => {
    if (!msg || !msg.id || quoteLines.some(l => l.messageId === msg.id)) return false
    const prefix = reason === 'auto'
      ? `- （自动展开原文片段｜${messageLabel(msg)}｜消息 ${msg.id}）：`
      : `- （引用原文｜${messageLabel(msg)}｜消息 ${msg.id}）：`
    const remaining = CONTEXT_LIMITS.quoteBudgetChars - quoteUsed - (quoteLines.length ? 1 : 0)
    if (remaining <= prefix.length + 8) return false
    let source = typeof msg.text === 'string' ? msg.text : ''
    if (reason === 'auto') {
      const snippet = autoSnippet(source, term, CONTEXT_LIMITS.autoSnippetChars)
      if (!snippet) return false
      source = snippet
    }
    const clipped = clipTextWithMarker(source.replace(/\r\n?/g, '\n').trim(), remaining - prefix.length, TRUNCATED_MARKER)
    if (!clipped.text) return false
    const line = prefix + clipped.text
    quoteLines.push({ id: msg.id, messageId: msg.id, line })
    expandedTrace.push({
      messageId: msg.id,
      reason,
      ...(term ? { term } : {}),
      ...(clipped.truncated ? { truncated: true } : {}),
      originalLength: source.length,
    })
    quoteUsed += line.length + (quoteLines.length > 1 ? 1 : 0)
    return true
  }
  const hotIdSet = new Set(hotMessageIds)
  for (const m of citedMessages) {
    if (hotIdSet.has(m.id)) continue // already in hot window with explicit text
    addExpanded(m, 'cited')
  }
  const autoMessages = list.filter(m => m && m.id && m.role !== 'system' && m.id !== excludeId
    && !hotIdSet.has(m.id) && !citedSet.has(m.id) && (m.role === 'user' || m.role === 'member')
    && typeof m.text === 'string' && m.text.trim())
  const autoCount = expandedTrace.filter(x => x.reason === 'auto').length
  let remainingAuto = CONTEXT_LIMITS.autoExpandMaxMessages - autoCount
  const terms = extractLookupTerms(taskText, memberNames)
  if (remainingAuto > 0 && terms.length) {
    const matched = []
    for (const term of terms) {
      for (let i = autoMessages.length - 1; i >= 0 && remainingAuto > 0; i--) {
        const m = autoMessages[i]
        if (expandedTrace.some(x => x.messageId === m.id)) continue
        if (m.text.toLowerCase().includes(term.toLowerCase())) {
          matched.push({ msg: m, term, index: i })
          remainingAuto--
        }
      }
      if (remainingAuto <= 0) break
    }
    // newest matched messages first
    matched.sort((a, b) => b.index - a.index)
    for (const hit of matched) addExpanded(hit.msg, 'auto', hit.term)
  }
  const quoteText = quoteLines.map(x => x.line).join('\n')

  const sections = []
  if (hotLines.length) sections.push(`【最近 1–2 轮原文】\n${hotLines.join('\n')}`)
  if (cardBlocks.length) sections.push(`【更早回合卡】\n${cardBlocks.join('\n')}`)
  if (quoteLines.length) sections.push(`【引用原文】\n${quoteText}`)
  const text = sections.length ? sections.join('\n\n') : '（暂无近期群聊）'
  return {
    text,
    trace: {
      hot: {
        turnIds: hotRunIds,
        messageIds: hotMessageIds,
        truncatedMessageIds: hotTruncatedIds,
        omittedCount: hotOmitted,
        chars: hotChars,
      },
      cards: {
        turnIds: cardTurnIds,
        omittedCount: cardsOmitted + cardsOmittedByBudget,
        chars: cardsChars,
      },
      expanded: expandedTrace,
      chars: text.length,
    },
  }
}

export default {
  CONTEXT_LIMITS,
  FINAL_RUN_STATUSES,
  TRUNCATED_MARKER,
  isSynthesisMessage,
  clipTextWithMarker,
  extractLocalSummary,
  extractCodeHints,
  buildTurnCardsFromData,
  formatTurnCard,
  extractLookupTerms,
  buildLayeredRecentContext,
}
