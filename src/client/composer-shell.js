import { postJsonRemote } from './api.js'
// Shared composer shell for Gemini / ChatGPT / intranet / group composers.
// Keeps every member's own state, send guards and trailing seats, while
// rendering the common outer wrap, error bar, native card/textarea and bottom
// row. Rendered as a plain helper so the DOM tree stays identical to the
// pre-dedup components (no extra wrapper element).
import { Spinner, formatCompactTokens } from './primitives.js'
import React from 'react'
const h = React.createElement

const CODEGRAPH_ICON = h('svg', {
  width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.7, strokeLinecap: 'round', 'aria-hidden': true,
}, h('path', { d: 'M10 7 6 15M14 7l4 8M8 18h8' }),
h('circle', { cx: 12, cy: 5, r: 3 }), h('circle', { cx: 5, cy: 18, r: 3 }), h('circle', { cx: 19, cy: 18, r: 3 }))

export function buildCodegraphCommand({ t, busy, disabled, available = true, onRun }) {
  const desc = t(busy ? 'codegraphBusyDesc' : available === false ? 'codegraphMissingDesc' : 'codegraphDesc')
  const blocked = !!(disabled || busy)
  return {
    key: 'codegraph-sync', icon: CODEGRAPH_ICON, slug: 'codegraph',
    label: t(busy ? 'codegraphSyncingCmd' : 'codegraphCmd'), desc, title: desc, disabled: blocked,
    onClick: () => { if (!blocked) onRun?.() },
  }
}

const COMPACT_RING_ICON = h('svg', {
  width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.7, strokeLinecap: 'round', 'aria-hidden': true,
}, h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }))

export function buildGeminiCompactCommand({ t, binding, compacting, disabled, onCompact }) {
  const b = binding && typeof binding === 'object' ? binding : null
  const bound = !!(b && b.bound === true)
  const busy = compacting === true || !!(b && b.compacting === true)
  const rawCtx = b && (b.contextTokens !== undefined ? b.contextTokens : b.context_tokens)
  const ctx = rawCtx !== undefined && rawCtx !== null && Number.isFinite(Number(rawCtx)) ? Number(rawCtx) : null
  const baseDesc = t('geminiCompactDescPrivate')
  const desc = !bound
    ? t('geminiCompactNoSessionPrivate')
    : busy
      ? t('geminiCompactBusyPrivate')
      : (ctx !== null ? baseDesc + ' · ' + formatCompactTokens(ctx) : baseDesc)
  const isDisabled = disabled === true || busy || !bound
  return {
    key: 'gemini-compact',
    icon: COMPACT_RING_ICON,
    label: busy ? t('geminiCompactingCmd') : t('geminiCompactCmd'),
    slug: 'compact',
    desc: desc,
    disabled: isDisabled,
    title: desc,
    onClick: function () { if (!isDisabled && typeof onCompact === 'function') Promise.resolve(onCompact()).catch(function () {}) },
  }
}

const accepted = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
function imageMime(file) {
  if (accepted.includes(file.type)) return file.type
  const ext = file.name?.match(/\.(png|jpe?g|webp|gif)$/i)?.[1]?.toLowerCase()
  return ext ? 'image/' + (ext === 'jpg' ? 'jpeg' : ext) : ''
}
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reader.onabort = reject
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

// Each scope owns a fresh queue. Late upload completions cannot move an attachment
// into another room or restore an item removed while uploading.
export function useAttachmentDraft(scope) {
  const [state, setState] = React.useState({ scope, items: [], error: '' })
  const serial = React.useRef(0)
  const current = React.useRef(state)
  const update = next => { current.current = next; setState(next) }
  if (scope !== state.scope) update({ scope, items: [], error: '' })
  const { items, error } = current.current
  function patch(id, change) {
    const queue = current.current
    if (!queue.items.some(x => x.id === id)) return
    update({ ...queue, items: queue.items.map(x => x.id === id ? { ...x, ...change } : x) })
  }
  function remove(ids, message = '') {
    const queue = current.current
    if (!queue.items.some(x => ids.includes(x.id))) return
    update({ ...queue, items: queue.items.filter(x => !ids.includes(x.id)), error: message })
  }
  const warn = error => update({ ...current.current, error })
  async function upload(file, id) {
    try {
      const image = imageMime(file)
      if (!image && file.path) {
        patch(id, { attachment: { kind: 'local_file', path: file.path, name: file.name } })
        return
      }
      const preview = await readFile(file)
      if (!current.current.items.some(x => x.id === id)) return
      if (image) patch(id, { preview })
      const roomKey = scope.replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 80).replace(/\.+$/, '-')
      const { attachment } = await postJsonRemote('/agy-panel/api/attachments/upload', {
        roomKey, kind: image ? 'image' : 'file', name: file.name, mime: image || file.type, dataBase64: preview.split(',')[1],
      })
      if (!attachment?.fileName || (image && !attachment.url)) throw new Error()
      patch(id, { preview: image ? attachment.url : null, attachment })
    } catch (err) {
      remove([id], err?.serverMessage || '附件上传失败，请重新添加。')
    }
  }
  function add(files) {
    if (current.current.items.length + files.length > 6) return warn('每条消息最多附带 6 个附件。')
    if (files.some(f => /\.(exe|bat|cmd|ps1|msi|vbs|scr|com|dll|sh|lnk|pif|hta|cpl|sys|reg|msp|vbe|wsf|wsh)$/i.test(f.name || f.path)))
      return warn('不支持此类可执行文件。')
    if (files.some(f => f.size > 10 * 1024 * 1024)) return warn('单个附件不能超过 10 MiB。')
    const pending = files.map(f => ({ id: ++serial.current, name: f.name || f.path?.split(/[\\/]/).pop(), image: !!imageMime(f) }))
    update({ scope, items: current.current.items.concat(pending), error: '' })
    files.forEach((file, i) => upload(file, pending[i].id))
  }
  return {
    items, error, warn, add, remove, pending: items.some(x => !x.attachment),
    list: items.map(x => x.attachment).filter(Boolean),
    clear: () => remove(items.map(x => x.id)),
  }
}

export function SharedComposerShell(props) {
  const t = props.t
  const { media, attachmentsDisabled } = props
  const picker = React.useRef(null)
  const [drag, setDrag] = React.useState(false)
  const btnRef = React.useRef(null)
  const menuRef = React.useRef(null)
  const [showMenu, setShowMenu] = React.useState(false)
  React.useEffect(() => {
    if (!showMenu || typeof document === 'undefined') return
    const outside = e => {
      if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) setShowMenu(false)
    }
    const escape = e => { if (e.key === 'Escape') setShowMenu(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [showMenu])
  function receive(e, data) {
    const entries = Array.from(data?.items || []).filter(x => x.kind === 'file').map(x => x.getAsFile?.()).filter(Boolean)
    const files = entries.length ? entries : Array.from(data?.files || [])
    if (!files.length) return
    e.preventDefault()
    if (attachmentsDisabled) return media.warn('出差 DS 仅支持文字，暂不支持附件。')
    if (!props.textareaProps.disabled) media.add(files)
  }
  const commandItems = Array.isArray(props.commandItems) ? props.commandItems.filter(Boolean) : []
  const hasCommands = commandItems.length > 0
  const plusBtn = (attachmentsDisabled && !hasCommands) ? null : h('div', { className: 'ec-plus-wrap', ref: btnRef },
    h('button', {
      type: 'button', className: 'ec-plus-btn', title: hasCommands ? '添加或指令' : '添加文件', 'aria-label': hasCommands ? '添加或指令' : '添加文件',
      'aria-haspopup': 'menu', 'aria-expanded': showMenu, disabled: props.textareaProps.disabled,
      onClick: () => setShowMenu(v => !v),
    }, h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', 'aria-hidden': true },
      h('path', { d: 'M8 3.25v9.5M3.25 8h9.5' }))))
  const plusMenu = (showMenu && (!attachmentsDisabled || hasCommands)) ? h('div', {
    className: 'ec-plus-menu' + (hasCommands ? ' ec-plus-menu--commands' : ''),
    role: 'menu', 'aria-label': hasCommands ? '添加与指令' : '添加', ref: menuRef,
  },
    attachmentsDisabled ? null : h('span', { className: 'ec-plus-menu-section' }, t ? t('plusSectionAdd') : '添加'),
    attachmentsDisabled ? null : h('button', {
      type: 'button', role: 'menuitem', className: 'ec-plus-menu-item', disabled: props.textareaProps.disabled,
      onClick: () => { setShowMenu(false); picker.current?.click() },
    },
      h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, 'aria-hidden': true },
        h('path', { d: 'M20 11.5l-8.5 8.4a6 6 0 01-8.5-8.5l9-9a4 4 0 015.7 5.7l-9 9a2 2 0 01-2.8-2.8l8-8' })),
      h('span', { className: 'ec-plus-menu-title' }, '文件'),
      h('small', { className: 'ec-plus-menu-slug' }, 'file')),
    hasCommands ? h('span', { className: 'ec-plus-menu-section' + (attachmentsDisabled ? '' : ' ec-plus-menu-section--spaced') }, t ? t('plusSectionCommands') : '指令') : null,
    commandItems.map(item => h('button', {
      key: item.key || item.label, type: 'button', role: 'menuitem', className: 'ec-plus-menu-item',
      disabled: item.disabled === true, title: item.title || undefined, 'data-plus-command': item.key || '1',
      onClick: () => { setShowMenu(false); if (typeof item.onClick === 'function') item.onClick() },
    },
      item.icon || null,
      h('span', { className: 'ec-plus-menu-title' }, item.label),
      item.slug ? h('small', { className: 'ec-plus-menu-slug' }, item.slug) : null,
      item.desc ? h('small', { className: 'ec-plus-menu-desc' }, item.desc) : null))) : null
  const strip = media.items.length ? h('div', { className: 'ec-composer-attachments' },
    media.items.map(item => h('div', { key: item.id, title: item.name, className: item.image ? undefined : 'ec-file-draft' },
      !item.image ? h('span', null, item.name) : item.preview ? h('img', { src: item.preview, alt: item.name }) : null,
      !item.attachment ? h(Spinner) : null,
      h('button', { type: 'button', 'aria-label': item.image ? '移除图片' : '移除文件', onClick: () => media.remove([item.id]) }, '×')))) : null
  const textarea = Object.assign({
    className: 'ec-textarea ec-native-input',
    rows: 1,
    value: props.draft,
    spellCheck: false,
    onPaste: e => receive(e, e.clipboardData),
  }, props.textareaProps || {})
  const errorBar = media.error || props.error
    ? h('div', { className: 'ec-composer-error', role: 'alert' },
      h('span', null, media.error || props.error),
      props.showDismiss === false ? null : h('button', {
        type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'),
        onClick: media.error ? () => media.warn('') : props.onDismissError,
      }, '✕'))
    : null
  return h('div', { className: props.wrapClassName, 'data-native-composer': props.dataNative },
    props.top || null,
    errorBar,
    h('div', {
      className: 'ec-composer ec-native-card' + (drag ? ' ec-composer--dragover' : ''),
      onDragOver: e => {
        if (Array.from(e.dataTransfer?.types || []).includes('Files')) { e.preventDefault(); setDrag(true) }
      },
      onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false) },
      onDrop: e => {
        setDrag(false)
        if (!e.dataTransfer?.files?.length && !Array.from(e.dataTransfer?.items || []).some(item => item.kind === 'file')) return
        e.preventDefault()
        receive(e, e.dataTransfer)
      },
    },
      !attachmentsDisabled ? h('input', { hidden: true, type: 'file', multiple: true, ref: picker,
        onChange: e => { media.add(Array.from(e.target.files)); e.target.value = '' },
      }) : null,
      plusMenu,
      strip,
      h('textarea', textarea),
      props.menu || null,
      h('div', { className: 'ec-composer-bottom ec-native-row' + (props.voiceActive ? ' ec-native-row--voice' : '') },
        h('div', { className: 'ec-composer-tools' }, plusBtn, props.hint ? h('div', { className: 'ec-composer-hint' }, props.hint) : null),
        h('div', { className: 'ec-native-trailing' }, props.trailing))),
    props.dock === undefined
      ? h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' })
      : props.dock)
}

// Insert transcribed text into the current selection and restore the caret
// after React applies the controlled value.
export function insertAtSelection(el, draft, text, change) {
  if (!text || typeof text !== 'string' || typeof change !== 'function') return
  let start = draft.length
  let end = start
  try {
    if (Number.isInteger(el?.selectionStart) && Number.isInteger(el.selectionEnd)) {
      start = el.selectionStart
      end = el.selectionEnd
    }
  } catch { /* no selection support */ }
  if (start < 0 || start > draft.length) start = draft.length
  if (end < start || end > draft.length) end = start
  const next = draft.slice(0, start) + text + draft.slice(end)
  change(next)
  if (!el) return
  try { el.focus() } catch { return }
  const pos = start + text.length
  setTimeout(() => {
    if (!el.isConnected || el.value !== next) return
    try { el.setSelectionRange(pos, pos) } catch { /* no selection support */ }
  }, 0)
}
