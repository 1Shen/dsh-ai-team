import { memberDefaultDisplayName } from './route-policy.mjs'
import fs from 'node:fs'
import path from 'node:path'

export const MAX_PERSONA_CHARS = 6000
export const PERSONA_FILES = Object.freeze({
  deepseek: 'deepseek.md', ds_intranet: 'ds_intranet.md',
  gemini: 'gemini.md', codex: 'codex.md',
})

export function resolvePersonasDir(baseDir) {
  return path.join(baseDir, 'personas')
}

export function defaultPersonaTemplate(memberId) {
  return `# ${memberDefaultDisplayName(memberId)}\n\n## 情境自适应规则\n日常交流自然简洁，写代码或正式报告时切换为严谨专业的表达。\n`
}

export function createPersonaStore({ baseDir, personasDir = null } = {}) {
  const dir = personasDir || resolvePersonasDir(baseDir)
  const cache = new Map()
  function ensureFiles() {
    fs.mkdirSync(dir, { recursive: true })
    const files = Object.entries(PERSONA_FILES).map(([memberId, file]) => {
      const target = path.join(dir, file)
      if (!fs.existsSync(target)) {
        try {
          fs.writeFileSync(target, defaultPersonaTemplate(memberId), { flag: 'wx' })
        } catch (err) {
          if (err.code !== 'EEXIST') throw err
        }
      }
      return { memberId, file, path: target }
    })
    return { dir, files }
  }

  function load(memberId) {
    if (!Object.hasOwn(PERSONA_FILES, memberId)) return null
    const file = PERSONA_FILES[memberId]
    const target = path.join(dir, file)
    if (!fs.existsSync(target)) ensureFiles()
    const { mtimeMs, size } = fs.statSync(target)
    const prev = cache.get(memberId)
    if (prev && prev.size === size && prev.value.mtimeMs === mtimeMs) return prev.value
    const raw = fs.readFileSync(target, 'utf8').replace(/^\uFEFF/, '')
    const content = raw.slice(0, MAX_PERSONA_CHARS).replace(/[\uD800-\uDBFF]$/, '')
    const value = Object.freeze({ memberId, file, path: target, content, chars: content.length,
      truncated: raw.length > content.length, mtimeMs })
    cache.set(memberId, { size, value })
    return value
  }

  return { dir, ensureFiles, load, list: () => Object.keys(PERSONA_FILES).map(load) }
}
