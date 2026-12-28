import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
export const MAX_ATTACHMENT_BODY_BYTES = 16 * 1024 * 1024
export const MAX_ATTACHMENTS_PER_MESSAGE = 6
export const IMAGE_PROMPT = '请查看附带的图片并结合上下文回答。'
export const UPLOAD_PATH = '/api/attachments/upload'
const types = new Map([
  ['image/png', ['png', b => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))]],
  ['image/jpeg', ['jpg', b => b.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))]],
  ['image/webp', ['webp', b => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP']],
  ['image/gif', ['gif', b => /^GIF8[79]a$/.test(b.toString('latin1', 0, 6))]],
])

function invalid(message = '附件不存在或格式不正确，请重新上传。', status = 400) {
  throw Object.assign(new Error(message), { status, code: 'INVALID_ATTACHMENT' })
}
function checkSize(size) {
  if (size > MAX_ATTACHMENT_BYTES) invalid('单个附件不能超过 10 MiB。', 413)
}
const imageExt = /\.(?:png|jpe?g|webp|gif)$/i
const blocked = /\.(?:exe|bat|cmd|ps1|msi|vbs|scr|com|dll|sh|lnk|pif|hta|cpl|sys|reg|msp|vbe|wsf|wsh)$/i
function extension(name) {
  if (typeof name !== 'string' || !name || name === '.' || /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(name) || blocked.test(name))
    invalid('文件名或文件类型不受支持。')
  const suffix = path.extname(name).slice(1).toLowerCase()
  return /^[a-z0-9]{1,16}$/.test(suffix) ? suffix : 'bin'
}
function checkFileContent(name, bytes) {
  if (imageExt.test(name) || bytes.subarray(0, 2).toString('latin1') === 'MZ' ||
      bytes.subarray(0, 4).toString('hex') === '7f454c46' ||
      (/\.(?:[cm]?[jt]sx?|py|txt|md|json|xml|html?|css|csv|ya?ml)$/i.test(name) && bytes.includes(0))) invalid()
}
function localFile(file) {
  if (typeof file !== 'string' || !path.isAbsolute(file) || /^(?:[\\/]{2})|[\x00-\x1f]|(?:^|[\\/])\.\.(?:[\\/]|$)/.test(file) ||
      (process.platform === 'win32' && !/^[a-z]:[\\/][^:]+$/i.test(file))) invalid()
  const name = path.basename(file)
  extension(name)
  try {
    const stat = fs.lstatSync(file)
    if (!stat.isFile() || stat.nlink !== 1 || path.relative(file, fs.realpathSync(file))) invalid()
    checkSize(stat.size)
    checkFileContent(name, fs.readFileSync(file))
    return { kind: 'local_file', name, path: file, size: stat.size }
  } catch (err) {
    if (err.code === 'INVALID_ATTACHMENT') throw err
    invalid()
  }
}

export function withFiles(text, paths) {
  if (!paths?.length) return text
  return (text ? text + '\n\n' : '') + '[附带本地文件，请直接读取查看，勿执行]\n- ' + paths.join('\n- ')
}
export function attachmentPrompt(list) {
  return list.some(x => x.kind !== 'image') ? '请查看附件并结合上下文回答。' : IMAGE_PROMPT
}
function validRoom(key) {
  return typeof key === 'string' && /^[A-Za-z0-9._-]{1,80}$/.test(key) && !key.endsWith('.')
}
function displayName(name, fallback) {
  return typeof name === 'string' && name ? name.split(/[\\/]/).pop().slice(0, 160) || fallback : fallback
}
function describe(roomKey, fileName, name, mime, size) {
  return { id: fileName.split('.')[0], kind: types.has(mime) ? 'image' : 'file', roomKey, fileName,
    name: displayName(name, fileName), mime, size, ...(types.has(mime) ? { url: '/agy-panel/api/attachments/' + roomKey + '/' + fileName } : {}) }
}

export function createAttachments(dataDir) {
  // Refuse links at both directory levels before creating a child or opening a file.
  function directory(roomKey, create) {
    if (!validRoom(roomKey)) invalid()
    if (create) fs.mkdirSync(dataDir, { recursive: true })
    let parent = fs.realpathSync(dataDir)
    for (const segment of ['attachments', roomKey]) {
      const dir = path.join(parent, segment)
      if (create && !fs.existsSync(dir)) fs.mkdirSync(dir, { mode: 0o700 })
      if (!fs.lstatSync(dir).isDirectory() || path.relative(dir, fs.realpathSync(dir))) invalid()
      parent = dir
    }
    return parent
  }
  function saveAttachment({ roomKey, name, mime, dataBase64, kind = 'image' }) {
    if (!['image','file'].includes(kind) || typeof dataBase64 !== 'string') invalid()
    checkSize(Math.floor(dataBase64.length / 4) * 3 - 2)
    const buffer = Buffer.from(dataBase64, 'base64')
    checkSize(buffer.length)
    if (buffer.toString('base64') !== dataBase64) invalid()
    let ext
    if (kind === 'file') {
      ext = extension(name)
      if (types.has(mime)) invalid()
      checkFileContent(name, buffer)
      mime = 'application/octet-stream'
    } else {
      if (!types.has(mime) || !types.get(mime)[1](buffer)) invalid()
      if (name) extension(name)
      ext = types.get(mime)[0]
    }
    const fileName = randomUUID() + '.' + ext
    const file = path.join(directory(roomKey, true), fileName)
    const fd = fs.openSync(file, 'wx', 0o600)
    try {
      try { fs.writeFileSync(fd, buffer) } finally { fs.closeSync(fd) }
    } catch (err) {
      try { fs.unlinkSync(file) } catch { /* best effort for incomplete writes */ }
      throw err
    }
    return { ...describe(roomKey, fileName, name, mime, buffer.length), path: file }
  }
  function locate(roomKey, fileName) {
    if (typeof fileName !== 'string' || !/^[a-f0-9-]{36}\.[a-z0-9]{1,16}$/.test(fileName)) invalid()
    try {
      const file = path.join(directory(roomKey, false), fileName)
      const real = fs.realpathSync(file)
      const stat = fs.lstatSync(file)
      if (!stat.isFile() || stat.nlink !== 1 || path.relative(file, real)) invalid()
      checkSize(stat.size)
      extension(fileName)
      if (!imageExt.test(fileName)) {
        checkFileContent(fileName, fs.readFileSync(real))
        return { real, mime: 'application/octet-stream', size: stat.size }
      }
      const [mime, [, matches]] = [...types].find(([, [ext]]) => fileName.endsWith('.' + ext))
      const header = Buffer.alloc(12)
      const fd = fs.openSync(real, 'r')
      try { fs.readSync(fd, header) } finally { fs.closeSync(fd) }
      if (!matches(header)) invalid()
      return { real, mime, size: stat.size }
    } catch (err) {
      if (err.code === 'INVALID_ATTACHMENT') throw err
      invalid()
    }
  }
  function readAttachment(roomKey, fileName) {
    const { real, mime } = locate(roomKey, fileName)
    return { buffer: fs.readFileSync(real), mime }
  }
  function resolveAttachments(rawList = []) {
    if (!Array.isArray(rawList) || rawList.length > MAX_ATTACHMENTS_PER_MESSAGE) invalid('每条消息最多附带 6 个附件。')
    const imagePaths = [], filePaths = []
    const publicList = rawList.map(item => {
      if (item?.kind === 'local_file') {
        const local = localFile(item.path)
        filePaths.push(local.path)
        return local
      }
      const { roomKey, fileName, name } = item || {}
      if (name !== undefined) extension(name)
      const { real, mime, size } = locate(roomKey, fileName)
      if (types.has(mime)) imagePaths.push(real)
      else filePaths.push(real)
      return describe(roomKey, fileName, name, mime, size)
    })
    return { publicList, imagePaths, filePaths }
  }
  return { saveAttachment, readAttachment, resolveAttachments }
}
