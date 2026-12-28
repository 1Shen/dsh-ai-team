// Safe OS file reveal: validate an existing local path (no UNC, no non-file
// URI schemes), then ask the file manager to highlight it. Never executes the
// target file itself.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile, spawn } from 'node:child_process'

const fail = (status, code, message) => Object.assign(new Error(message), { status, code })
const MAX_PATH_CHARS = 1024

function validateLocalPath(value) {
  if (/^[\\/]{2}/.test(value)) throw fail(400, 'INVALID_PATH', '不支持 UNC 路径。')
  if (/[\x00-\x1f]/.test(value) || (process.platform === 'win32' && value.replace(/^[a-z]:[\\/]/i, '').includes(':'))) {
    throw fail(400, 'INVALID_PATH', '文件路径不合法。')
  }
}

export function normalizeRevealPath(rawPath, cwd = '') {
  let p = typeof rawPath === 'string' ? rawPath.trim() : ''
  if (!p) throw fail(400, 'INVALID_PATH', '文件路径不能为空。')
  if (p.length > MAX_PATH_CHARS) throw fail(400, 'INVALID_PATH', '文件路径过长。')
  if (p.includes('\0')) throw fail(400, 'INVALID_PATH', '文件路径不合法。')
  if (p.startsWith('file://')) {
    try { p = fileURLToPath(p.replace(/#L\d+(?:-L?\d+)?$/i, '')) } catch { throw fail(400, 'INVALID_PATH', 'file:// 路径不合法。') }
  }
  validateLocalPath(p)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(p) && !/^[a-zA-Z]:[\\/]/.test(p)) throw fail(400, 'INVALID_PATH', '仅支持本地文件路径。')
  if (!path.isAbsolute(p)) {
    if (!cwd) throw fail(400, 'CWD_UNAVAILABLE', '房间工作目录不可用，无法定位相对路径。')
    validateLocalPath(cwd)
    p = path.resolve(cwd, p)
    validateLocalPath(p)
  }
  return p
}

export function defaultReveal(target, isDirectory, platform, launch = spawn) {
  return new Promise((resolve, reject) => {
    const done = () => resolve()
    const onError = err => reject(err)
    try {
      if (platform === 'win32') {
        if (target.includes('"') || target.includes('\0')) throw fail(400, 'INVALID_PATH', '文件路径不合法。')
        const child = launch('explorer.exe', [(isDirectory ? '' : '/select,') + '"' + target + '"'],
          { windowsVerbatimArguments: true, windowsHide: false, stdio: 'ignore' })
        child.once('error', onError)
        child.once('spawn', done)
        child.unref?.()
      } else if (platform === 'darwin') {
        const child = execFile('open', ['-R', target], done)
        if (child && typeof child.on === 'function') child.on('error', onError)
      } else {
        const child = execFile('xdg-open', [isDirectory ? target : path.dirname(target)], done)
        if (child && typeof child.on === 'function') child.on('error', onError)
      }
    } catch (err) { onError(err) }
  })
}

export function createFsReveal({ store = null, platform = process.platform, spawnExplorer = null, resolveCwdForAnchor = null } = {}) {
  const realOrNull = p => { try { return p ? fs.realpathSync(p) : null } catch { return null } }
  async function roomCwd(body) {
    const gid = typeof body?.group_id === 'string' ? body.group_id.trim() : ''
    const anchor = typeof body?.anchor_session_id === 'string' ? body.anchor_session_id.trim() : ''
    let room = null
    try { if (gid && store?.getGroupMeta) room = store.getGroupMeta(gid) } catch { room = null }
    if (!room && anchor && store?.listGroupSummaries) {
      try { room = store.listGroupSummaries().find(g => g && g.anchorSessionId === anchor) || null } catch { room = null }
    }
    if (room && typeof room.cwd === 'string' && room.cwd) return room.cwd
    if (anchor && typeof resolveCwdForAnchor === 'function') {
      try {
        const info = await resolveCwdForAnchor(anchor)
        const cwd = typeof info === 'string' ? info : (info && typeof info.cwd === 'string' ? info.cwd : '')
        if (cwd) return cwd
      } catch { /* fall through */ }
    }
    return ''
  }
  async function reveal(body = {}) {
    const cwd = await roomCwd(body)
    const candidate = normalizeRevealPath(body.path, cwd)
    const realTarget = realOrNull(candidate)
    if (!realTarget) throw fail(404, 'FILE_NOT_FOUND', '文件不存在或无法访问。')
    validateLocalPath(realTarget)
    let isDirectory = false
    try { isDirectory = fs.statSync(realTarget).isDirectory() } catch { throw fail(404, 'FILE_NOT_FOUND', '文件不存在或无法访问。') }
    try {
      if (typeof spawnExplorer === 'function') await spawnExplorer({ target: realTarget, isDirectory, platform })
      else await defaultReveal(realTarget, isDirectory, platform)
    } catch {
      throw fail(500, 'REVEAL_FAILED', '无法打开资源管理器定位文件。')
    }
    return { ok: true, revealed: true, path: realTarget, isDirectory }
  }
  return { reveal, normalizeRevealPath }
}
