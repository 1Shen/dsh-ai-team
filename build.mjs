// Bundle src/client -> dist/client.js for DSH Desktop (reproducible, no minify).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = path.dirname(fileURLToPath(import.meta.url))
const outfile = path.join(root, 'dist', 'client.js')
const lfCss = {
  name: 'lf-css',
  setup(b) {
    b.onLoad({ filter: /\.css$/ }, async args => ({
      contents: (await fs.promises.readFile(args.path, 'utf8')).replace(/\r\n?/g, '\n'),
      loader: 'text',
    }))
  },
}
const result = await build({
  entryPoints: [path.join(root, 'src', 'client', 'index.js')],
  bundle: true, platform: 'browser', format: 'cjs', external: ['react'],
  loader: { '.css': 'text' }, charset: 'utf8', minify: false, write: false,
  plugins: [lfCss],
  banner: { js: "window.__ModuleLoader__.load({\n  id: '@local/dsh-ai-team',\n  factory(require) {\n    const module = { exports: {} };\n    const exports = module.exports;" },
  footer: { js: "    return module.exports.default || module.exports;\n  }\n});" },
})
const code = result.outputFiles[0].text.replace(/\r\n/g, '\n')
if (code.charCodeAt(0) === 0xFEFF) throw new Error('build output has BOM')
fs.mkdirSync(path.dirname(outfile), { recursive: true })
fs.writeFileSync(outfile, code, 'utf8')
console.log('built dist/client.js (' + Buffer.byteLength(code) + ' bytes)')
