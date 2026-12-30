import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { isUtf8 } from 'node:buffer'

export const MAX_HANDOFF_REPORT_BYTES = 10 * 1024 * 1024
const fail = (code, message) => ({ ok: false, code, message })
const invalid = () => fail('REPORT_INVALID_PATH', '报告路径无效。')
const outside = () => fail('REPORT_OUTSIDE_WORKSPACE', '报告必须位于当前工作区内。')
const device = /^(?:con|prn|aux|nul|conin\$|conout\$|com[0-9¹²³]|lpt[0-9¹²³]) *(?:\.|$)/i
const sensitive = /^(?:\.git|\.dsh|\.env(?:\..*)?|relay\.config\.json|runtime\.json)$|\.(pem|key|p12|pfx)$/i

// Normalize before persisting a handoff so the original absolute path never enters chat.
export function reportPath(cwd, report) {
  if (typeof cwd !== 'string' || !path.isAbsolute(cwd) || /^[\\/]{2}/.test(cwd) || typeof report !== 'string' ||
      !report || /^(?:[\\/]{2}|[a-z]:(?![\\/]))/i.test(report) || report.includes('\0')) return invalid()
  if (report.split(/[\\/]/).includes('..')) return outside()
  const file = report.replace(/\\/g, '/')
  const remotePath = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join('/')
  if (path.isAbsolute(remotePath) || remotePath.split('/').includes('..')) return outside()
  const parts = remotePath.split('/')
  if (!remotePath || remotePath.length > 1024 ||
      parts.some(p => device.test(p) || /[\x00-\x1f<>:"|?*]|[. ]$/.test(p))) return invalid()
  if (parts.some(p => sensitive.test(p))) return fail('REPORT_SENSITIVE_PATH', '禁止推送凭据或配置文件。')
  return { ok: true, remotePath }
}

export function resolveHandoffReportFile({ cwd, report, activeCodes = [] } = {}) {
  const target = reportPath(cwd, report)
  if (!target.ok) return target
  try {
    const root = fs.realpathSync.native(cwd)
    if (!fs.statSync(root).isDirectory()) return invalid()
    let file = root, st
    for (const part of target.remotePath.split('/')) {
      file = path.join(file, part)
      st = fs.lstatSync(file)
      if (st.isSymbolicLink()) return fail('REPORT_SYMLINK', '报告路径禁止经过符号链接。')
    }
    if (!st.isFile()) return fail('REPORT_NOT_FILE', '报告必须是普通文件。')
    const localPath = fs.realpathSync.native(file)
    const canonical = reportPath(root, localPath)
    if (!canonical.ok) return canonical
    if (st.size > MAX_HANDOFF_REPORT_BYTES) return fail('REPORT_TOO_LARGE', '报告超过 10 MiB。')
    const bytes = fs.readFileSync(localPath)
    if (bytes.length !== st.size || !isUtf8(bytes)) return fail('REPORT_INVALID_CONTENT', '请提供稳定的 UTF-8 文本报告。')
    const text = bytes.toString('utf8')
    if (text.includes('\0') || text.includes('[关于你的私下了解]') || /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|\/relay\s+\d{8}/i.test(text) ||
        Array.from(activeCodes).some(code => code && (text.includes(code) || canonical.remotePath.includes(code)))) {
      return fail('REPORT_SENSITIVE_CONTENT', '报告含私密信息或凭据，已阻止推送。')
    }
    // Bind the bytes reviewed here to the later upload, including after approval.
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    return { ok: true, localPath, remotePath: canonical.remotePath, size: bytes.length, sha256 }
  } catch (err) {
    return err.code === 'ENOENT' ? fail('REPORT_NOT_FOUND', '未找到交接报告。') : fail('REPORT_UNREADABLE', '无法读取交接报告。')
  }
}

export function formatIntranetReportNotice({ status, remotePath, size, report }) {
  if (status === 'pushed') return '[交接参考报告已同步到内网工作区：' + remotePath + '（' + size + ' 字节）] 请直接读取工作区内的该文件获取完整交接单与上下文。'
  return '[注意：本机 dsh-relay-client 暂不支持自动同步交接报告（' + report + '），该文件未推送到内网工作区。]'
}
