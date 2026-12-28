// Shared composer shell for Gemini / ChatGPT / intranet / group composers.
// Keeps every member's own state, send guards and trailing seats, while
// rendering the common outer wrap, error bar, native card/textarea and bottom
// row. Rendered as a plain helper so the DOM tree stays identical to the
// pre-dedup components (no extra wrapper element).
import { postJsonRemote } from './api.js'
import { Spinner } from './primitives.js'
import React from 'react'
const h = React.createElement

const accepted = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reader.onabort = reject
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

// Each scope owns a fresh queue. Late upload completions cannot move an image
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
      const preview = await readImage(file)
      if (!current.current.items.some(x => x.id === id)) return
      patch(id, { preview })
      const roomKey = scope.replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 80).replace(/\.+$/, '-')
      const { attachment } = await postJsonRemote('/agy-panel/api/attachments/upload', {
        roomKey, name: file.name, mime: file.type, dataBase64: preview.split(',')[1],
      })
      if (!attachment?.url) throw new Error()
      patch(id, { preview: attachment.url, attachment })
    } catch (err) {
      remove([id], err?.serverMessage || '图片上传失败，请重新添加。')
    }
  }
  function add(files) {
    if (current.current.items.length + files.length > 6) return warn('每条消息最多附带 6 张图片。')
    if (files.some(f => !accepted.includes(f.type))) return warn('仅支持 PNG、JPEG、WebP 和 GIF 图片。')
    if (files.some(f => f.size > 10 * 1024 * 1024)) return warn('单张图片不能超过 10 MiB。')
    const pending = files.map(f => ({ id: ++serial.current, name: f.name }))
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
  const { media, attachmentsDisabled, insertText } = props
  const picker = React.useRef(null)
  const [drag, setDrag] = React.useState(false)
  function receive(e, data) {
    const entries = Array.from(data?.items || []).filter(x => x.kind === 'file').map(x => x.getAsFile?.()).filter(Boolean)
    const files = entries.length ? entries : Array.from(data?.files || [])
    if (!files.length) return
    const isImage = file => (file.type || '').startsWith('image/')
    const images = files.filter(isImage)
    const paths = files.filter(file => !isImage(file) && file.path).map(file => '\x60' + file.path + '\x60')
    if (!images.length && !paths.length) return
    e.preventDefault()
    if (images.length && attachmentsDisabled) return media.warn('出差 DS 仅支持文字，暂不支持发图。')
    if (props.textareaProps.disabled) return
    if (paths.length) insertText(paths.join(' '))
    if (images.length) media.add(images)
  }
  const attach = attachmentsDisabled ? null : h('button', {
    type: 'button', className: 'ec-attach-btn', title: '添加图片', 'aria-label': '添加图片',
    disabled: props.textareaProps.disabled, onClick: () => picker.current?.click(),
  }, h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7 },
    h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
    h('circle', { cx: 9, cy: 10, r: 2 }), h('path', { d: 'M4 18l5-4 3 2 5-6 4 5' })))
  const strip = media.items.length ? h('div', { className: 'ec-composer-attachments' },
    media.items.map(item => h('div', { key: item.id, title: item.name },
      item.preview ? h('img', { src: item.preview, alt: item.name }) : null,
      !item.attachment ? h(Spinner) : null,
      h('button', { type: 'button', 'aria-label': '移除图片', onClick: () => media.remove([item.id]) }, '×')))) : null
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
      !attachmentsDisabled ? h('input', { hidden: true, type: 'file', multiple: true, accept: accepted.join(','), ref: picker,
        onChange: e => { media.add(Array.from(e.target.files)); e.target.value = '' },
      }) : null,
      strip,
      h('textarea', textarea),
      props.menu || null,
      h('div', { className: 'ec-composer-bottom ec-native-row' + (props.voiceActive ? ' ec-native-row--voice' : '') },
        props.hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, attach, props.hint) : h('div', { className: 'ec-composer-tools' }, attach),
        h('div', { className: 'ec-native-trailing' }, props.trailing))),
    props.dock === undefined
      ? h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' })
      : props.dock)
}
