import React from 'react'
import { copyText } from './api.js'
import { groupMentionSegments } from './group-helpers.js'
import { REMOTE_FOLD_CHARS, REMOTE_FOLD_LINES } from './i18n.js'
import { remoteFoldPreview, remoteNeedsFold } from './remote-status.js'
import { decodeRevealDisplay, isLocalFilePathText, revealErrorText, revealPath } from './primitives.js'

const h = React.createElement
const MAX_DEPTH = 4
const MAX_CHARS = 100000
const MAX_CELLS = 4096
const fence = /^ {0,3}(```+|~~~+)(.*)$/
const heading = /^ {0,3}(#{1,6})[ \t]+(.*)$/
const rule = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})[ \t]*$/
const quote = /^ {0,3}>[ \t]?/
const bullet = /^( {0,3})(?:([-*+])|(\d{1,9})\.)[ \t]+(.*)$/

// A pipe inside a code span or after an escape belongs to the cell.
function splitRow(line) {
  const row = []
  const s = line.trim()
  let start = s.startsWith('|') ? 1 : 0
  let ticks = 0
  for (let i = start; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { i++; continue }
    if (s[i] === '`') {
      const at = i
      while (s[i + 1] === '`') i++
      const size = i - at + 1
      if (!ticks || size === ticks) ticks = ticks ? 0 : size
    } else if (!ticks && s[i] === '|') {
      row.push(s.slice(start, i).trim())
      start = i + 1
    }
  }
  if (start < s.length) row.push(s.slice(start).trim())
  return row
}

function tableAt(lines, i) {
  const divider = lines[i + 1]
  if (!divider || !lines[i].includes('|') || !divider.includes('|') || !/^[ |:\t-]+$/.test(divider)) return null
  const cols = splitRow(divider)
  if (!cols.length || !cols.every(cell => /^:?-{3,}:?$/.test(cell))) return null
  const header = splitRow(lines[i])
  if (header.length !== cols.length) return null
  const align = cols.map(cell => cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : (cell.startsWith(':') ? 'left' : null))
  return { type: 'table', header, align, rows: [] }
}

function readList(lines, i, depth, budget) {
  const first = bullet.exec(lines[i])
  const ordered = !!first[3]
  const indent = first[1].length
  const items = []
  const padding = ' '.repeat(indent + 2)
  while (i < lines.length) {
    const match = bullet.exec(lines[i])
    if (!match || !!match[3] !== ordered || match[1].length !== indent) break
    i++
    const task = /^\[([ xX])\](?:\s+|$)/.exec(match[4])
    const checked = task ? task[1] !== ' ' : null
    const body = [match[4].slice(task ? task[0].length : 0)]
    const nested = []
    let childIndent = 0
    while (i < lines.length) {
      const line = lines[i]
      if (!line.trim()) {
        let next = i + 1
        while (next < lines.length && !lines[next].trim()) next++
        if (next >= lines.length) break
        if (!lines[next].startsWith(padding)) {
          if (bullet.test(lines[next])) i = next
          break
        }
        if (nested.length) nested.push(...lines.slice(i, next))
        i = next
        continue
      }
      const indented = line.startsWith(padding)
      if (!indented && (nested.length || startsBlock(line) || tableAt(lines, i))) break
      if (indented && (nested.length || startsBlock(line.slice(padding.length)) || tableAt(lines, i))) {
        if (!nested.length) childIndent = line.length - line.trimStart().length
        nested.push(line.slice(Math.min(childIndent, line.length - line.trimStart().length)))
      } else body.push(line.trimStart())
      i++
    }
    const children = nested.length ? readBlocks(nested, depth + 1, budget) : []
    items.push({ text: body.join('\n'), checked, children })
  }
  return { block: { type: 'list', ordered, start: ordered ? Number(first[3]) : 1, items }, next: i }
}

function startsBlock(line) {
  return fence.test(line) || heading.test(line) || rule.test(line) || quote.test(line) || bullet.test(line)
}

function readBlocks(lines, depth, budget) {
  const blocks = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const open = fence.exec(line)
    const title = heading.exec(line)
    if (open) {
      const close = new RegExp('^ {0,3}' + open[1][0] + '{' + open[1].length + ',}[ \\t]*$')
      const start = ++i
      while (i < lines.length && !close.test(lines[i])) i++
      blocks.push({ type: 'code', lang: open[2].trim().split(/\s+/, 1)[0], text: lines.slice(start, i).join('\n') })
      i++
    } else if (title) {
      blocks.push({ type: 'heading', level: title[1].length, text: title[2].trimEnd().replace(/(?<=[ \t])#+$/, '').trimEnd() })
      i++
    } else if (rule.test(line)) {
      blocks.push({ type: 'hr' })
      i++
    } else if (depth < MAX_DEPTH && quote.test(line)) {
      const inner = []
      while (i < lines.length && quote.test(lines[i])) inner.push(lines[i++].replace(quote, ''))
      blocks.push({ type: 'blockquote', blocks: readBlocks(inner, depth + 1, budget) })
    } else if (depth < MAX_DEPTH && bullet.test(line)) {
      const list = readList(lines, i, depth, budget)
      blocks.push(list.block)
      i = list.next
    } else {
      const table = tableAt(lines, i)
      if (table) {
        const width = table.header.length
        budget.cells -= width
        i += 2
        while (i < lines.length && lines[i].includes('|') && !startsBlock(lines[i])) {
          // Charge padded cells too, so a wide header cannot amplify tiny rows.
          budget.cells -= width
          if (budget.cells < 0) break
          const row = splitRow(lines[i++]).slice(0, width)
          while (row.length < width) row.push('')
          table.rows.push(row)
        }
        if (budget.cells < 0) break
        blocks.push(table)
      } else {
        const start = i++
        while (i < lines.length && lines[i].trim() && !startsBlock(lines[i]) && !tableAt(lines, i)) i++
        blocks.push({ type: 'paragraph', text: lines.slice(start, i).join('\n') })
      }
    }
  }
  return blocks
}

export function parseMarkdownBlocks(text) {
  const source = String(text ?? '').replace(/\r\n?/g, '\n')
  const literal = () => [{ type: 'literal', text: source }]
  if (source.length > MAX_CHARS) return literal()
  const lines = source.split('\n')
  if (lines.length > 3000) return literal()
  const budget = { cells: MAX_CELLS }
  const blocks = readBlocks(lines, 0, budget)
  return budget.cells < 0 ? literal() : blocks
}

function readLink(line, start, options) {
  // Bound lookahead even for an incomplete stream of opening brackets.
  const end = Math.min(line.length, start + 4096)
  let mid = start + 1
  while (mid < end && line[mid] !== ']' && line[mid] !== '[') mid++
  if (mid === start + 1 || line[mid] !== ']' || line[mid + 1] !== '(') return null
  let depth = 1
  for (let i = mid + 2; i < end; i++) {
    if (line[i] === '(') depth++
    if (line[i] !== ')') continue
    depth--
    if (depth) continue
    const label = line.slice(start + 1, mid)
    const target = line.slice(mid + 2, i).trim()
    let node = { type: 'text', text: line.slice(start, i + 1) }
    if (/^file:\/\//i.test(target) && options.allowFileReveal) {
      node = { type: 'file', label, rawPath: target, displayPath: decodeRevealDisplay(target) }
    } else if (/^https?:\/\/[^\s<>"']+$/i.test(target)) {
      node = { type: 'extlink', label, href: target }
    }
    return { node, next: i + 1 }
  }
  return null
}

const formats = { '***': 'boldItalic', '**': 'strong', '__': 'strong', '*': 'em', '_': 'em', '~~': 'del' }
const bareUrl = /https?:\/\/[^\s<>"'`，。；：！？、（）【】「」]+/iy

function inlineLine(line, options, result) {
  // Keep pending delimiters on a bounded stack. Code and links are atomic,
  // so punctuation in their contents never closes an outer emphasis span.
  const stack = []
  let out = result
  let plain = ''
  function flush() {
    if (!plain) return
    if (options.members?.length && plain.includes('@')) {
      for (const seg of groupMentionSegments(plain, options.members)) out.push(seg)
    } else out.push({ type: 'text', text: plain })
    plain = ''
  }
  let i = 0
  while (i < line.length) {
    const ch = line[i]
    if (ch === '\\' && /[\\`*_{}\[\]()#+\-.!~|]/.test(line[i + 1])) {
      plain += line[i + 1]
      i += 2
      continue
    }
    if (ch === '`') {
      const mark = line[i + 1] === '`' ? '``' : '`'
      const start = i + mark.length
      const end = line.indexOf(mark, start)
      if (end > start) {
        flush()
        const inner = line.slice(start, end)
        const text = options.table ? inner.replace(/\\\|/g, '|') : inner
        out.push(options.allowFileReveal && isLocalFilePathText(text)
          ? { type: 'file', label: text, rawPath: text, displayPath: text }
          : { type: 'code', text })
        i = end + mark.length
        continue
      }
      plain += mark
      i = start
      continue
    }
    if (ch === '[') {
      const link = readLink(line, i, options)
      if (link) {
        flush()
        out.push(link.node)
        i = link.next
        continue
      }
    }
    if (ch === 'h' || ch === 'H') {
      bareUrl.lastIndex = i
      const match = bareUrl.exec(line)
      if (match) {
        let end = bareUrl.lastIndex
        const mark = stack.at(-1)?.mark
        if (mark && line.startsWith(mark, end - mark.length)) end -= mark.length
        while (end > i && /[.,;:!?)\]}，。；：！？）】]/.test(line[end - 1])) end--
        const href = line.slice(i, end)
        if (/^https?:\/\/./i.test(href)) {
          flush()
          out.push({ type: 'extlink', label: href, href })
          i = end
          continue
        }
      }
    }
    if (ch === '*' || ch === '_' || ch === '~') {
      let size = 1
      while (line[i + size] === ch) size++
      const prev = line[i - 1] || ''
      const next = line[i + size] || ''
      const top = stack.at(-1)
      const canClose = prev && !/\s/.test(prev) && !(ch === '_' && /[a-z0-9]/i.test(next))
      if (canClose && top && size <= 3 && line.startsWith(top.mark, i)) {
        flush()
        stack.pop()
        top.parent.push({ type: formats[top.mark], children: out })
        out = top.parent
        i += top.mark.length
        continue
      }
      const mark = line.slice(i, i + size)
      if (formats[mark] && stack.length < MAX_DEPTH && next && !/\s/.test(next) && !(ch === '_' && /[a-z0-9]/i.test(prev))) {
        flush()
        stack.push({ parent: out, mark })
        out = []
      } else plain += mark
      i += size
      continue
    }
    plain += ch
    i++
  }
  flush()
  while (stack.length) {
    const { parent, mark } = stack.pop()
    const tail = parent.at(-1)
    if (tail?.type === 'text') tail.text += mark
    else parent.push({ type: 'text', text: mark })
    for (const node of out) {
      if (node.type === 'text' && parent.at(-1).type === 'text') parent.at(-1).text += node.text
      else parent.push(node)
    }
    out = parent
  }
}

export function parseMarkdownInline(text, options = {}) {
  const source = String(text ?? '')
  if (source.length > MAX_CHARS) return [{ type: 'text', text: source }]
  const result = []
  const lines = source.split('\n')
  for (const [index, line] of lines.entries()) {
    if (index) result.push({ type: 'br' })
    inlineLine(line, options, result)
  }
  return result
}

function MarkdownCodeBlock({ t, block }) {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef(null)
  const generation = React.useRef(0)
  React.useEffect(() => {
    setCopied(false)
    return () => { generation.current++; clearTimeout(timer.current) }
  }, [block.text])
  async function copy() {
    const id = ++generation.current
    clearTimeout(timer.current)
    try {
      await copyText(block.text)
      if (id !== generation.current) return
      setCopied(true)
      timer.current = setTimeout(() => setCopied(false), 1800)
    } catch { if (id === generation.current) setCopied(false) }
  }
  return h('div', { className: 'ec-md-fence' },
    h('div', { className: 'ec-md-code-head' },
      h('span', { className: 'ec-md-code-lang' }, block.lang || 'code'),
      h('button', { type: 'button', className: 'ec-md-code-copy', onClick: copy }, t(copied ? 'copied' : 'copy'))),
    h('pre', { className: 'ec-md-pre' }, h('code', { className: 'ec-md-code' }, block.text)))
}

function renderInline(nodes, ctx) {
  return nodes.map((node, key) => {
    switch (node.type) {
      case 'text': return node.text
      case 'br': return h('br', { key })
      case 'code': return h('code', { key, className: 'ec-md-inline' }, node.text)
      case 'mention': return h('span', { key, className: 'ec-group-mention' }, node.text)
      case 'extlink': return h('a', { key, className: 'ec-ext-link', href: node.href, target: '_blank', rel: 'noopener noreferrer' }, node.label)
      case 'file': return h('button', {
        key, type: 'button', className: 'ec-file-link', title: ctx.t('groupRevealTitle', { path: node.displayPath }),
        onClick(event) {
          event?.preventDefault?.()
          event?.stopPropagation?.()
          return ctx.reveal(node.rawPath)
        },
      }, node.label)
      case 'boldItalic': return h('strong', { key }, h('em', null, renderInline(node.children, ctx)))
      default: return h(node.type, { key }, renderInline(node.children, ctx))
    }
  })
}

function renderBlocks(blocks, ctx) {
  const inline = (text, options = ctx) => renderInline(parseMarkdownInline(text, options), ctx)
  return blocks.map((block, key) => {
    switch (block.type) {
      case 'literal': return h('div', { key, className: 'ec-md-literal' }, block.text)
      case 'heading': return h('h' + block.level, { key }, inline(block.text))
      case 'hr': return h('hr', { key })
      case 'blockquote': return h('blockquote', { key }, renderBlocks(block.blocks, ctx))
      case 'code': return h(MarkdownCodeBlock, { key, t: ctx.t, block })
      case 'list': return h(block.ordered ? 'ol' : 'ul', { key, start: block.ordered ? block.start : undefined },
        block.items.map((item, index) => h('li', { key: index, className: item.checked === null ? undefined : 'ec-md-task' },
          item.checked === null ? null : h('input', { type: 'checkbox', checked: item.checked, disabled: true, readOnly: true }),
          inline(item.text), renderBlocks(item.children, ctx))))
      case 'table': {
        const cellOptions = { ...ctx, table: true }
        const row = (cells, index, tag) => h('tr', { key: index }, cells.map((cell, col) =>
          h(tag, { key: col, style: { textAlign: block.align[col] || 'left' } }, inline(cell, cellOptions))))
        return h('div', { key, className: 'ec-md-table-wrap' },
          h('table', { className: 'ec-md-table' },
            h('thead', null, row(block.header, 0, 'th')),
            h('tbody', null, block.rows.map((cells, index) => row(cells, index, 'td')))))
      }
      default: return h('p', { key }, inline(block.text))
    }
  })
}

export function MarkdownContent(props) {
  const { t, mentionMembers, revealContext, onRevealPath, maxChars = REMOTE_FOLD_CHARS, maxLines = REMOTE_FOLD_LINES } = props
  const [expanded, setExpanded] = React.useState(false)
  const [error, setError] = React.useState('')
  const text = String(props.text ?? '')
  const long = props.collapsible && remoteNeedsFold(text, maxChars, maxLines)
  // Keep the synthetic ellipsis out of Markdown syntax and copied code.
  const folded = long && !expanded
  const shown = folded ? remoteFoldPreview(text, maxChars, maxLines).slice(0, -1).slice(0, maxChars) : text
  const blocks = React.useMemo(() => parseMarkdownBlocks(shown), [shown])
  async function reveal(path) {
    setError('')
    try {
      if (onRevealPath) await onRevealPath(path)
      else await revealPath(path, revealContext)
    } catch (err) { setError(revealErrorText(t, err)) }
  }
  const content = React.useMemo(() => renderBlocks(blocks, {
    t, members: mentionMembers, allowFileReveal: !!(revealContext || onRevealPath), reveal,
  }), [blocks, t, mentionMembers, onRevealPath, !!revealContext, revealContext?.groupId, revealContext?.anchorId])
  return h(React.Fragment, null,
    h('div', { className: 'ec-md' + (props.className ? ' ' + props.className : '') }, content, folded ? '…' : null),
    error ? h('div', { className: 'ec-note ec-group-reveal-error', role: 'alert' }, error) : null,
    long ? h('button', {
      type: 'button', className: 'ec-link ec-remote-fold', 'aria-expanded': expanded,
      onClick: () => setExpanded(value => !value),
    }, t(expanded ? 'remoteFoldCollapse' : 'remoteFoldExpand')) : null)
}
