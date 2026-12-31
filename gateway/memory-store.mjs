import { randomUUID } from 'node:crypto'
import { detectSensitiveContent } from './repo-rooms.mjs'
import { meta } from './db.mjs'
export const ALLOWED_DISTILL_MEMBERS = Object.freeze(['deepseek', 'gemini', 'codex'])
const MEMBER_SET = new Set(ALLOWED_DISTILL_MEMBERS)

function day(ms, offset = 0) {
  const d = new Date(ms)
  d.setDate(d.getDate() - offset)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}
const iso = ms => new Date(ms).toISOString()
const clean = text => String(text || '').replace(/\s+/g, ' ').trim()
const safe = text => typeof text === 'string' && !!text.trim() && !detectSensitiveContent(text).sensitive
const textOf = lines => lines.length ? lines.join('\n') + '\n' : ''
const COLUMNS = 'id, layer, member_id, category, summary, importance, status, superseded_by, source_channel, source_turn_id, event_date, created_at, updated_at'

function parseResult(raw) {
  if (typeof raw !== 'string') throw Error('missing output')
  const start = raw.indexOf('{')
  let quoted = false, depth = 0
  for (let i = start; i >= 0 && i < raw.length; i++) {
    const ch = raw[i]
    if (quoted && ch === '\\') { i++; continue }
    if (ch === '"') quoted = !quoted
    if (quoted) continue
    if (ch === '{') depth++
    if (ch === '}' && --depth === 0) return JSON.parse(raw.slice(start, i + 1))
  }
  throw Error('invalid output')
}
function rowOut(r) {
  return { id: r.id, layer: r.layer, memberId: r.member_id, category: r.category, summary: r.summary,
    importance: r.importance, status: r.status, eventDate: r.event_date }
}
function activeDuplicate(db, layer, memberId, summary) {
  return !!db.prepare("SELECT 1 FROM user_memories WHERE layer=? AND member_id=? AND summary=? AND status='active' LIMIT 1").get(layer, memberId, summary)
}
function insertMemory(db, { layer, memberId = '', category = '', summary, importance = 3,
  sourceChannel = '', sourceTurnId = '', eventDate = '', nowMs = Date.now() }) {
  const id = 'm-' + randomUUID(), ts = iso(nowMs)
  db.prepare(`INSERT INTO user_memories (${COLUMNS}) VALUES (?,?,?,?,?,?,'active','',?,?,?,?,?)`)
    .run(id, layer, memberId, category, summary, importance, sourceChannel, sourceTurnId, eventDate, ts, ts)
  return db.prepare('SELECT * FROM user_memories WHERE id=?').get(id)
}
function revision(db, { batchId, memoryId, action, before, after, reason, memberId = '', createdAt = iso(Date.now()) }) {
  db.prepare(`INSERT INTO memory_revisions (batch_id, memory_id, action, before_json, after_json, reason, member_id, created_at)
    VALUES (?,?,?,?,?,?,?,?)`).run(batchId, memoryId, action, before == null ? null : JSON.stringify(before),
    after == null ? null : JSON.stringify(after), String(reason || ''), memberId, createdAt)
}

export { MEMBER_SET, day, iso, clean, safe, textOf, COLUMNS, parseResult, rowOut, activeDuplicate, insertMemory, revision }

// Undoing an insert leaves an audit row, not a retrievable archived memory.
// An earlier reverted update/archive must not hide a later legitimate archive.
export const visibleMemory = `m.id NOT IN (
  SELECT i.memory_id FROM memory_revisions i JOIN memory_revisions r
    ON r.memory_id=i.memory_id AND r.reason='revert '||i.batch_id
  WHERE i.action='insert' AND r.action='revert')`

export function searchMemories({ db, memberId = '', query, limit = 8, includeArchived = false } = {}) {
  if (!db || (memberId !== '' && !MEMBER_SET.has(memberId)) || typeof query !== 'string') return []
  const words = clean(query).slice(0, 120).split(' ').filter(Boolean)
  if (!words.length) return []
  const n = Math.max(1, Math.min(20, Math.trunc(limit) || 8))
  const status = includeArchived === true ? "IN ('active','archived')" : "= 'active'"
  const sql = "SELECT m.* FROM user_memories m WHERE m.status " + status +
    " AND ((m.member_id='' AND m.layer IN ('core','rule','journal')) OR (m.layer='bond' AND m.member_id=? AND m.member_id<>''))" +
    " AND " + visibleMemory +
    " AND ("
  const order = ") ORDER BY m.status='active' DESC, m.importance DESC, m.updated_at DESC, m.rowid DESC LIMIT ?"
  const match = words.every(w => /^[\p{L}\p{N}]+$/u.test(w)) ? words.map(w => '"' + w + '"*').join(' AND ') : ''
  const fts = 'm.rowid IN (SELECT rowid FROM user_memories_fts WHERE user_memories_fts MATCH ?)'
  let useFts = false
  if (match) {
    try {
      const hits = db.prepare(sql + fts + order).all(memberId, match, n)
      if (hits.length === n && hits.every(r => r.status === 'active') && words.every(w => /^[a-z0-9]+$/i.test(w))) return hits.map(rowOut)
      useFts = hits.length > 0
    } catch { /* LIKE also covers installations without FTS. */ }
  }
  const like = words.map(() => "m.summary LIKE ? ESCAPE '\\'").join(' AND ')
  const patterns = words.map(w => '%' + w.replace(/[\\%_]/g, ch => '\\' + ch) + '%')
  return db.prepare(sql + (useFts ? fts + ' OR ' : '') + like + order)
    .all(memberId, ...(useFts ? [match] : []), ...patterns, n).map(rowOut)
}

export function memorySummary(db, exportDir, limitCommits) {
  const counts = { total: 0, core: 0, bond: 0, journal: 0, rule: 0 }
  const rows = db.prepare("SELECT * FROM user_memories WHERE status='active' ORDER BY importance DESC,updated_at DESC,rowid DESC").all()
  for (const row of rows) { counts[row.layer]++; counts.total++ }
  const item = row => ({ ...rowOut(row), updatedAt: row.updated_at })
  const core = rows.filter(r => !r.member_id && ['core','rule'].includes(r.layer)).map(item)
  const byMember = fn => Object.fromEntries(ALLOWED_DISTILL_MEMBERS.map(id => [id, fn(id)]))
  const bonds = byMember(id => rows.filter(r => r.layer === 'bond' && r.member_id === id).map(item))
  const recentJournal = rows.filter(r => r.layer === 'journal' && !r.member_id).map(item)
    .sort((a,b) => b.eventDate.localeCompare(a.eventDate))
  const archivedJournal = db.prepare("SELECT * FROM user_memories m WHERE status='archived' AND layer='journal' AND member_id='' AND " + visibleMemory + " ORDER BY event_date DESC,rowid DESC LIMIT 20").all().map(item)
  const total = status => db.prepare('SELECT COUNT(*) n FROM user_memories m WHERE status=? AND ' + visibleMemory).get(status).n
  const stats = { activeCore: core.length, activeBonds: byMember(id => bonds[id].length), activeJournal: recentJournal.length,
    archivedTotal: total('archived'), supersededTotal: total('superseded'),
    lastConsolidatedAt: meta(db, 'memory_last_consolidated') || null }
  const sections = { core, bonds, recentJournal, archivedJournal,
    bondLastUpdatedAt: byMember(id => bonds[id].map(r => r.updatedAt).sort().at(-1) || null) }
  const limit = Math.min(50, Math.max(1, Math.trunc(limitCommits) || 10))
  const commits = db.prepare("SELECT batch_id, MIN(created_at) date, MIN(reason) reason, MIN(member_id) member_id FROM memory_revisions WHERE action!='revert' GROUP BY batch_id ORDER BY MIN(id) DESC LIMIT ?").all(limit)
    .map(r => ({ hash: r.batch_id, date: r.date,
      reverted: !!db.prepare("SELECT 1 FROM memory_revisions WHERE action='revert' AND reason=?").get('revert ' + r.batch_id),
      message: /^(distill|consolidate)\(/.test(r.reason) ? r.reason : 'distill(' + (r.member_id || 'deepseek') + '): ' + (r.reason || '更新记忆') }))
  const bullet = entries => textOf(entries.map(r => '- ' + r.summary))
  const month = recentJournal[0]?.eventDate.slice(0,7)
  const latestJournal = textOf(recentJournal.filter(r => r.eventDate.startsWith(month)).reverse().map(r => '- ' + r.eventDate + ' ' + r.summary))
  return { repoDir: exportDir || db.prepare('PRAGMA database_list').get()?.file || 'gateway.db', storage: 'sqlite',
    counts, stats, sections, commits, files: { userCore: bullet(core), bonds: byMember(id => bullet(bonds[id])), latestJournal } }
}
