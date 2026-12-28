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

function invalid(message = '图片不存在或格式不正确，请重新上传。', status = 400) {
  throw Object.assign(new Error(message), { status, code: 'INVALID_ATTACHMENT' })
}
function checkSize(size) {
  if (size > MAX_ATTACHMENT_BYTES) invalid('单张图片不能超过 10 MiB。', 413)
}
function validRoom(key) {
  return typeof key === 'string' && /^[A-Za-z0-9._-]{1,80}$/.test(key) && !key.endsWith('.')
}
function displayName(name, fallback) {
  return typeof name === 'string' && name ? name.split(/[\\/]/).pop().slice(0, 160) || fallback : fallback
}
function describe(roomKey, fileName, name, mime, size) {
  return { id: fileName.split('.')[0], kind: 'image', roomKey, fileName,
    name: displayName(name, fileName), mime, size, url: '/agy-panel/api/attachments/' + roomKey + '/' + fileName }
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
  function saveAttachment({ roomKey, name, mime, dataBase64 }) {
    if (!types.has(mime) || typeof dataBase64 !== 'string') invalid()
    checkSize(Math.floor(dataBase64.length / 4) * 3 - 2)
    const buffer = Buffer.from(dataBase64, 'base64')
    checkSize(buffer.length)
    const [ext, matches] = types.get(mime)
    if (!matches(buffer) || buffer.toString('base64') !== dataBase64) invalid()
    const fileName = randomUUID() + '.' + ext
    const file = path.join(directory(roomKey, true), fileName)
    fs.writeFileSync(file, buffer, { flag: 'wx', mode: 0o600 })
    return { ...describe(roomKey, fileName, name, mime, buffer.length), path: file }
  }
  function locate(roomKey, fileName) {
    if (typeof fileName !== 'string' || !/^[a-z0-9-]{8,64}\.(?:png|jpg|webp|gif)$/.test(fileName)) invalid()
    try {
      const file = path.join(directory(roomKey, false), fileName)
      const real = fs.realpathSync(file)
      const stat = fs.lstatSync(file)
      if (!stat.isFile() || stat.nlink !== 1 || path.relative(file, real)) invalid()
      checkSize(stat.size)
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
    if (!Array.isArray(rawList) || rawList.length > MAX_ATTACHMENTS_PER_MESSAGE) invalid('每条消息最多附带 6 张图片。')
    const imagePaths = []
    const publicList = rawList.map(item => {
      const { roomKey, fileName, name } = item || {}
      const { real, mime, size } = locate(roomKey, fileName)
      imagePaths.push(real)
      return describe(roomKey, fileName, name, mime, size)
    })
    return { publicList, imagePaths }
  }
  return { saveAttachment, readAttachment, resolveAttachments }
}
