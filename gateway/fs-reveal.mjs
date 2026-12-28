// Safe OS file reveal: validate a local path inside allowed roots, then ask the
// file manager to highlight it. Never executes the target file itself.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'

const fail = (status, code, message) => Object.assign(new Error(message), { status, code })
const MAX_PATH_CHARS = 1024

export function normalizeRevealPath(rawPath, cwd = '') {
  let p = typeof rawPath === 'string' ? rawPath.trim() : ''
  if (!p) throw fail(400, 'INVALID_PATH', '文件路径不能为空。')
  if (p.length > MAX_PATH_CHARS) throw fail(400, 'INVALID_PATH', '文件路径过长。')
  if (p.includes('\0')) throw fail(400, 'INVALID_PATH', '文件路径不合法。')
  if (p.startsWith('file://')) {
    try { p = fileURLToPath(p.replace(/#L\d+(?:-L?\d+)?$/i, '')) } catch { throw fail(400, 'INVALID_PATH', 'file:// 路径不合法。') }
  }
  if (/^\\\\/.test(p) || /^\/\//.test(p)) throw fail(400, 'INVALID_PATH', '不支持 UNC 路径。')
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(p) && !/^[a-zA-Z]:[\\/]/.test(p)) throw fail(400, 'INVALID_PATH', '仅支持本地文件路径。')
  if (!path.isAbsolute(p)) {
    if (!cwd) throw fail(400, 'CWD_UNAVAILABLE', '房间工作目录不可用，无法定位相对路径。')
    p = path.resolve(cwd, p)
  }
  return p
}

function defaultReveal(target, isDirectory, platform) {
  return new Promise((resolve, reject) => {
    const done = () => resolve()
    const onError = err => reject(err)
    try {
      if (platform === 'win32') {
        // explorer.exe often exits with code 1 even after opening; ignore exit code,
        // reject only when the process could not be spawned.
        const child = execFile('explorer.exe', isDirectory ? [target] : ['/select,' + target], { windowsHide: false }, done)
        if (child && typeof child.on === 'function') child.on('error', onError)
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

export function createFsReveal({ store = null, groupDir = '', dataDir = '', platform = process.platform, spawnExplorer = null } = {}) {
  const isWin = platform === 'win32'
  const realOrNull = p => { try { return p ? fs.realpathSync(p) : null } catch { return null } }
  function roomCwd(body) {
    const gid = typeof body?.group_id === 'string' ? body.group_id.trim() : ''
    const anchor = typeof body?.anchor_session_id === 'string' ? body.anchor_session_id.trim() : ''
    let room = null
    try { if (gid && store?.getGroupMeta) room = store.getGroupMeta(gid) } catch { room = null }
    if (!room && anchor && store?.listGroupSummaries) {
      try { room = store.listGroupSummaries().find(g => g && g.anchorSessionId === anchor) || null } catch { room = null }
    }
    return room && typeof room.cwd === 'string' ? room.cwd : ''
  }
  function allowedRoots(cwd) {
    const raw = [cwd]
    try { for (const g of store?.listGroupSummaries?.() || []) raw.push(g && g.cwd) } catch { /* ignore */ }
    raw.push(groupDir || store?.dir || '')
    raw.push(dataDir || process.env.TEAM_GATEWAY_DIR || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'team-gateway'))
    return [...new Set(raw.filter(Boolean).map(realOrNull).filter(Boolean))]
  }
  function insideRoot(root, target) {
    const r = isWin ? root.toLowerCase() : root
    const t = isWin ? target.toLowerCase() : target
    const rel = path.relative(r, t)
    if (!rel) return true
    if (path.isAbsolute(rel)) return false
    return rel !== '..' && !rel.startsWith('..' + path.sep)
  }
  async function reveal(body = {}) {
    const cwd = roomCwd(body)
    const candidate = normalizeRevealPath(body.path, cwd)
    const realTarget = realOrNull(candidate)
    if (!realTarget) throw fail(404, 'FILE_NOT_FOUND', '文件不存在或无法访问。')
    if (!allowedRoots(cwd).some(root => insideRoot(root, realTarget))) throw fail(403, 'PATH_OUT_OF_SCOPE', '文件路径不在允许的工作范围内。')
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
