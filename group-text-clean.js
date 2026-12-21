// v17 Phase A: conservative, deterministic voice-transcript cleanup.
// Only the derived `modelText` sent to models is cleaned; the user's original
// message is always kept verbatim for display, audit and evidence lookup.
//
// Whitelist (per DESIGN.md section 8.2), nothing else is removed:
//   1. sentence-initial / standalone filler particles followed by a comma or
//      enumeration comma: 嗯， / 呃、 / 啊， ...
//   2. immediate stutter repetition of a small set of non-ambiguous words:
//      这个这个 -> 这个, 我们我们 -> 我们 ...
//   3. extra spaces/tabs in unprotected prose (never inside code/quotes/paths).
// Words like 那个 / 其实 / 就是 / 然后 are intentionally NOT removed.
// Protected regions: fenced code, inline code, all common quote pairs, URLs,
// Windows/POSIX paths, @mentions and numeric tokens. Negation words are never
// touched because only the exact filler/stutter patterns above are removed.

export const VOICE_CLEANUP_VERSION = 1

const PROTECTED_PATTERNS = [
  /```[\s\S]*?```/g, // fenced code block
  /`[^`\n]*`/g, // inline code
  /"[^"\n]*"/g, // ASCII double quotes
  /'[^'\n]*'/g, // ASCII single quotes
  /“[^”\n]*”/g, // Chinese double quotes
  /‘[^’\n]*’/g, // Chinese single quotes
  /「[^」\n]*」/g,
  /『[^』\n]*』/g,
  /https?:\/\/[^\s<>"'`]+/gi, // URLs
  /\b[A-Za-z]:\\[^\s<>"'`]+/g, // Windows absolute paths
  /(?:^|[\s(（])(?:~\/|\.{0,2}\/)[^\s<>"'`]*[\/\\][^\s<>"'`]*/g, // POSIX paths
  /\b[\w.-]+[\/\\][\w./\\-]+/g, // relative/other path-like tokens
  /@[A-Za-z0-9_\-\u4e00-\u9fff]+/g, // @mentions
  /\b\d+(?:[.,:/-]\d+)*\b/g, // numbers / versions / dates
]

// Only these repeated words are treated as stutters. In particular "那个",
// "其实", "就是", "然后" are deliberately absent (they often carry meaning).
const STUTTER_WORDS = [
  '这个', '这里', '那里', '我们', '你们', '他们', '一个', '一下', '现在',
]
const STUTTER_RE = new RegExp('((?:' + STUTTER_WORDS.join('|') + '))\\1+', 'g')

const FILLER_CHARS = '嗯|呃|额|唔|啊|哦|噢'
// A filler is removed only when it starts a sentence/clause or stands alone,
// and is followed by a comma / enumeration comma (with optional spaces).
const FILLER_HEAD_RE = new RegExp('(^|[。！？!?；;：:，,、\\n])([ \\t]*)(?:' + FILLER_CHARS + ')(?:[，,、]+[ \\t]*|[ \\t]+(?=[，,、]))', 'g')
// "嗯嗯，" / "呃呃，" at sentence start: repeated pure interjection + comma.
const FILLER_REPEAT_RE = new RegExp('(^|[。！？!?；;：:，,、\\n])([ \\t]*)(?:' + FILLER_CHARS + ')(?:' + FILLER_CHARS + ')+(?:[，,、]+[ \\t]*)', 'g')

function keepLeadingSeparator(pre, ws) {
  // A single separator space right after a protected token (e.g. "@name 嗯，")
  // or at the start of a line must survive filler removal.
  if (!ws) return ''
  if (pre === '' || pre === '\n') return ' '
  return ''
}

// Conservative safeguard from DESIGN.md: skip removals near negation words.
const NEGATION_RE = /(?:不要|不能|不得|不可|无需|没有|禁止|避免|勿|别|不)/

function nearNegation(s, start, end) {
  const before = s.slice(Math.max(0, start - 4), start)
  const after = s.slice(end, Math.min(s.length, end + 4))
  return NEGATION_RE.test(before + after)
}

function splitProtected(text) {
  // Build a mask of protected ranges, then return alternating unprotected /
  // protected segments. Overlapping matches are merged.
  const ranges = []
  for (const re of PROTECTED_PATTERNS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      if (!m[0]) { re.lastIndex++; continue }
      let start = m.index
      let end = m.index + m[0].length
      // Some patterns include a leading whitespace/prefix character; keep the
      // prefix unprotected so it can still be normalized separately.
      if ((m[0][0] === ' ' || m[0][0] === '(') && m[0].length > 1) { start += 1 }
      ranges.push({ start, end })
      if (m[0].length === 0) re.lastIndex++
    }
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end)
  const merged = []
  for (const r of ranges) {
    if (r.end <= r.start) continue
    const last = merged[merged.length - 1]
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end)
    else merged.push({ ...r })
  }
  const out = []
  let cur = 0
  for (const r of merged) {
    const start = Math.max(cur, Math.min(text.length, r.start))
    const end = Math.max(start, Math.min(text.length, r.end))
    if (start > cur) out.push({ text: text.slice(cur, start), protected: false })
    if (end > start) out.push({ text: text.slice(start, end), protected: true })
    cur = Math.max(cur, end)
  }
  if (cur < text.length) out.push({ text: text.slice(cur), protected: false })
  return out
}

function cleanProse(segment) {
  let s = String(segment || '')
  const before = s
  // 1) filler particles at sentence/clause boundaries (and repeated pure interjections) before comma/enumeration comma.
  s = s.replace(FILLER_REPEAT_RE, (m, pre, ws, offset, whole) => nearNegation(whole, offset, offset + m.length) ? m : pre + keepLeadingSeparator(pre, ws))
  // Run twice so adjacent sentence-start fillers after a removed one can also go.
  for (let i = 0; i < 2; i++) s = s.replace(FILLER_HEAD_RE, (m, pre, ws, offset, whole) => nearNegation(whole, offset, offset + m.length) ? m : pre + keepLeadingSeparator(pre, ws))
  // 2) immediate stutter repetition of the conservative word list.
  s = s.replace(STUTTER_RE, (m, word, offset, whole) => nearNegation(whole, offset, offset + m.length) ? m : word)
  // 3) extra spaces/tabs only; preserve single spaces and newlines.
  s = s.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+\n/g, '\n')
  return { text: s, changed: s !== before }
}

/**
 * Clean a user message for model consumption.
 * @param {string} rawText original user text
 * @param {{ enabled?: boolean }} [options]
 * @returns {{ modelText: string, changed: boolean, removedChars: number, originalChars: number, cleanedChars: number, version: number }}
 */
export function cleanVoiceText(rawText, { enabled = true } = {}) {
  const raw = typeof rawText === 'string' ? rawText : String(rawText ?? '')
  if (enabled === false || !raw) {
    return { modelText: raw, changed: false, removedChars: 0, originalChars: raw.length, cleanedChars: raw.length, version: VOICE_CLEANUP_VERSION }
  }
  const segments = splitProtected(raw)
  const cleaned = segments.map(seg => seg.protected ? seg.text : cleanProse(seg.text).text).join('')
  const removedChars = Math.max(0, raw.length - cleaned.length)
  return {
    modelText: cleaned,
    changed: removedChars > 0,
    removedChars,
    originalChars: raw.length,
    cleanedChars: cleaned.length,
    version: VOICE_CLEANUP_VERSION,
  }
}

/** Normalize the tiny cleanup metadata stored on user messages/runs. */
export function normalizeCleanupMeta(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return null
  const changed = meta.changed === true
  const removedChars = Math.max(0, Math.min(1_000_000, Number(meta.removedChars) || 0))
  const originalChars = Math.max(0, Math.min(1_000_000, Number(meta.originalChars) || 0))
  const cleanedChars = Math.max(0, Math.min(1_000_000, Number(meta.cleanedChars) || 0))
  return {
    enabled: meta.enabled !== false,
    changed,
    removedChars,
    originalChars,
    cleanedChars,
    version: Number(meta.version) || VOICE_CLEANUP_VERSION,
  }
}

export const __test = { splitProtected, cleanProse, STUTTER_RE }
