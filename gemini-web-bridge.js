import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { userInfo } from 'node:os'

export function findChrome(env = process.env, exists = fs.existsSync) {
  return [env.DSH_CHROME_PATH, ...['C:\\Program Files', 'C:\\Program Files (x86)', env.LOCALAPPDATA]
    .filter(Boolean).map(base => path.win32.join(base, 'Google\\Chrome\\Application\\chrome.exe'))]
    .find(file => file && exists(file))
}

function openChrome() {
  const file = findChrome()
  if (!file) throw problem(404, 'CHROME_NOT_FOUND')
  return new Promise((resolve, reject) => {
    const child = spawn(file, ['--app=https://gemini.google.com'], { detached: true, stdio: 'ignore', windowsHide: false })
    child.once('error', () => reject(problem(503, 'CHROME_FAILED')))
    child.once('spawn', () => { child.unref(); resolve() })
  })
}

function problem(status, code) {
  return Object.assign(new Error(code), { status, code })
}

function reportDirectory(cwd) {
  if (!cwd || !path.isAbsolute(cwd) || /^[/\\]{2}/.test(cwd) || !fs.statSync(cwd, { throwIfNoEntry: false })?.isDirectory())
    throw problem(400, 'INVALID_WORKSPACE')
  let dir = fs.realpathSync(cwd)
  for (const segment of ['docs', 'reports']) {
    dir = path.resolve(dir, segment)
    try { fs.mkdirSync(dir) } catch (err) { if (err.code !== 'EEXIST') throw err }
    if (!fs.lstatSync(dir).isDirectory() || path.relative(dir, fs.realpathSync(dir)))
      throw problem(400, 'INVALID_WORKSPACE')
  }
  return dir
}

async function saveReport(store, room, body) {
  const { markdown } = body
  if (typeof markdown !== 'string' || !markdown.trim()) throw problem(400, 'EMPTY_REPORT')
  const dir = reportDirectory(room.cwd)
  const importedAt = new Date().toISOString()
  const stamp = importedAt.slice(0, 19).replace(/[-:]/g, '').replace('T', '-')
  const filename = 'gemini-web-' + stamp + '-' + randomBytes(2).toString('hex') + '.md'
  const absPath = path.resolve(dir, filename)
  if (path.dirname(absPath) !== dir) throw problem(400, 'INVALID_WORKSPACE')
  const relPath = 'docs/reports/' + filename
  const title = (typeof body.title === 'string' && body.title.trim() || markdown.trim()).split(/\r?\n/, 1)[0].slice(0, 100)
  let sourceUrl = ''
  try {
    const url = new URL(body.sourceUrl)
    if (url.origin === 'https://gemini.google.com') sourceUrl = url.origin + url.pathname
  } catch {}
  const header = ['---', 'source: Gemini Web', 'time: ' + importedAt, 'room: ' + JSON.stringify(room.name),
    ...(sourceUrl ? ['url: ' + JSON.stringify(sourceUrl)] : []), '---', '', ''].join('\n')
  fs.writeFileSync(absPath, header + markdown, { flag: 'wx', mode: 0o600 })
  const msg = store.appendExternalReportMessage(room.id, {
    source: 'gemini-web', title, relPath, absPath, charCount: markdown.length, sourceUrl, importedAt,
  }, markdown.trim().split(/\r?\n/, 5).join('\n').slice(0, 300))
  await store.flushAll()
  return { roomId: room.id, reportRelPath: relPath, reportAbsPath: absPath, messageId: msg.id }
}

export function createGeminiWebBridge({ store, dir, pluginVersion, port = process.env.DSH_GEMINI_WEB_BRIDGE_PORT || 47821, now = Date.now, launch = openChrome }) {
  port = Number(port)
  const file = path.join(dir, 'gemini-web-bridge.json')
  let token = '', activeRoomId = null, queue = [], running = false
  function persist(value) {
    fs.mkdirSync(dir, { recursive: true })
    const tmp = file + '.' + randomBytes(8).toString('hex')
    fs.writeFileSync(tmp, '', { flag: 'wx', mode: 0o600 })
    try {
      if (process.platform === 'win32') {
        const account = (process.env.USERDOMAIN ? process.env.USERDOMAIN + '\\' : '') + userInfo().username
        execFileSync('icacls.exe', [tmp, '/inheritance:r', '/grant:r', account + ':F'], { windowsHide: true, stdio: 'ignore' })
      }
      fs.writeFileSync(tmp, JSON.stringify({ token: value, port }))
      fs.renameSync(tmp, file)
      token = value
    } finally { fs.rmSync(tmp, { force: true }) }
  }
  function rooms() {
    const list = store.listGroupSummaries()
    const hidden = new Set(list.flatMap(r => [r.hubSessionId, r.clarifySessionId]).filter(Boolean))
    return list.filter(r => !r.archived && !r.hidden && !hidden.has(r.anchorSessionId) && !['hub', 'clarify'].includes(r.kind))
      .map(({ id, name, cwd, updatedAt }) => ({ id, name, cwd, updatedAt }))
  }
  function target(id) {
    const room = rooms().find(r => r.id === id)
    if (!room) throw problem(400, 'INVALID_ROOM')
    return room
  }
  function select(id) { activeRoomId = id }
  function status() { return { ok: true, running, port, chromeAvailable: !!findChrome(), activeRoomId, hasToken: !!token } }
  function prune() { queue = queue.filter(item => now() - item.createdAt < 300000) }
  async function action(name, body) {
    if (name === 'active') {
      select(typeof body.roomId === 'string' && body.roomId ? body.roomId : null)
    }
    else if (name === 'open') await launch()
    else if (!running) throw problem(503, 'BRIDGE_OFFLINE')
    else if (name === 'token') {
      if (body.rotate === true) { persist(randomBytes(24).toString('hex')); queue = [] }
      return { ok: true, token }
    } else if (name === 'send-prompt') {
      const room = target(body.roomId)
      if (typeof body.prompt !== 'string' || !body.prompt.trim()) throw problem(400, 'EMPTY_PROMPT')
      prune()
      if (queue.length >= 16) throw problem(429, 'QUEUE_FULL')
      select(room.id)
      queue.push({ id: randomBytes(8).toString('hex'), roomId: room.id, roomName: room.name, prompt: body.prompt, createdAt: now() })
      if (body.openWindow) {
        try { await launch() } catch (err) {
          // The prompt remains available for a manual Chrome launch.
          return { ok: true, warning: err.code || 'CHROME_FAILED' }
        }
      }
    } else throw problem(404, 'NOT_FOUND')
    return { ok: true }
  }
  const server = http.createServer(async (req, res) => {
    const respond = (code, data = {}) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify({ ok: code === 200, ...data }))
    }
    const origin = req.headers.origin
    // Chrome can omit Origin on a service-worker GET. All data routes still require pairing.
    if ((!origin && req.method !== 'GET') || origin !== undefined && !/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) return respond(403)
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-DSH-Bridge-Token')
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST')
      if (req.method === 'OPTIONS') return respond(204)
    }
    const given = Buffer.from(req.headers['x-dsh-bridge-token'] || '')
    if (!running || given.length !== token.length || !timingSafeEqual(given, Buffer.from(token))) return respond(401)
    try {
      switch (req.method + ' ' + req.url) {
        case 'GET /bridge/health': return respond(200, { pluginVersion, activeRoomId })
        case 'GET /bridge/rooms': return respond(200, { rooms: rooms(), activeRoomId })
        case 'GET /bridge/pending-prompt':
          prune()
          return respond(200, { item: queue.shift() || null })
        case 'POST /bridge/import': {
          const chunks = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > 2 * 1024 * 1024) return respond(413)
            chunks.push(chunk)
          }
          let body
          try { body = JSON.parse(Buffer.concat(chunks)) } catch { return respond(400) }
          if (!running || !timingSafeEqual(given, Buffer.from(token))) return respond(401)
          if (!body) return respond(400)
          return respond(200, await saveReport(store, target(body.roomId ?? activeRoomId), body))
        }
        default: return respond(404)
      }
    } catch (err) { respond(err.status || 500, { code: err.status ? err.code : 'IMPORT_FAILED' }) }
  })
  function start() {
    return new Promise(resolve => {
      function failed() { running = false; console.warn('Gemini Web bridge unavailable'); resolve(false) }
      server.on('error', failed)
      try {
        server.listen(port, '127.0.0.1', () => {
          try {
            port = server.address().port
            const saved = fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8'))
            persist(/^[a-f0-9]{48}$/.test(saved?.token) ? saved.token : randomBytes(24).toString('hex'))
            running = true
            resolve(true)
          } catch { server.close(); failed() }
        }).unref()
      } catch { failed() }
    })
  }
  function close() { running = false; queue = []; server.close(); server.closeAllConnections() }
  return { start, close, status, action }
}
