import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createAttachments, MAX_ATTACHMENT_BYTES, IMAGE_PROMPT } from '../gateway/attachments.mjs'
import { createGroupResource } from '../gateway/routes-group.mjs'
import { createGroupRunner } from '../gateway/runner.mjs'
import { createGroupStore } from '../gateway/repo-rooms.mjs'
import { buildExecArgs } from '../gateway/adapters/codex-adapter.mjs'
import { openDb, meta } from '../gateway/db.mjs'
import { geminiDm } from '../gateway/gemini-dm.mjs'
import { createCodexPanelHost } from '../gateway/codex-panel.mjs'

const png = Buffer.from('89504e470d0a1a0a', 'hex')
const input = { roomKey: 'room-1', name: '图.png', mime: 'image/png', dataBase64: png.toString('base64') }
function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'team-images-'))
  const db = openDb(':memory:')
  t.after(() => { db.close(); fs.rmSync(dir, { recursive: true, force: true }) })
  return { dir, db, attachments: createAttachments(dir) }
}
function req(url, body) {
  return new Request('http://127.0.0.1:47820' + url, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { host: '127.0.0.1:47820', 'x-dsh-employee-center': '1', 'content-type': 'application/json' },
  })
}
test('image headers, MIME, limits, public metadata and real paths', t => {
  const { dir, attachments: a } = setup(t)
  for (const [mime, data] of [['image/png', png], ['image/jpeg', Buffer.from('ffd8ff','hex')],
    ['image/webp', Buffer.from('RIFF0000WEBP')], ['image/gif', Buffer.from('GIF89a')], ['image/gif', Buffer.from('GIF87a')]]) {
    const image = a.saveAttachment({ ...input, mime, dataBase64: data.toString('base64') })
    assert.deepEqual(a.readAttachment(image.roomKey, image.fileName), { buffer: data, mime })
    const { publicList, imagePaths } = a.resolveAttachments([{ ...image, path: 'fake', url: 'fake', mime: 'fake' }])
    assert.deepEqual(imagePaths, [image.path])
    assert.equal(publicList[0].url, image.url)
    assert.equal(publicList[0].mime, mime)
    assert.ok(!('path' in publicList[0]))
  }
  for (const roomKey of ['.', '..', '../x', 'a/b', 'a\\b', 'a'.repeat(81)]) assert.throws(() => a.saveAttachment({ ...input, roomKey }))
  for (const mime of ['image/jpeg','image/webp','image/gif','image/svg+xml']) assert.throws(() => a.saveAttachment({ ...input, mime }))
  assert.throws(() => a.saveAttachment({ ...input, dataBase64: input.dataBase64 + '?' }))
  assert.throws(() => a.saveAttachment({ ...input, dataBase64: Buffer.alloc(MAX_ATTACHMENT_BYTES + 1).toString('base64') }), {status:413})
  assert.throws(() => a.resolveAttachments({}))
  assert.throws(() => a.resolveAttachments(Array(7).fill({})), /6/)
  assert.throws(() => a.readAttachment('room-1', '../12345678.png'))
  assert.throws(() => a.readAttachment('room-1', 'missing1.png'))
  fs.symlinkSync(dir, path.join(dir,'attachments','link'), 'junction')
  assert.throws(() => a.saveAttachment({ ...input, roomKey:'link' }))
  assert.throws(() => a.readAttachment('link', '12345678.png'))
})
test('upload alone allows >1 MiB, GET returns private binary data', async t => {
  const { attachments } = setup(t)
  const route = createGroupResource({ attachments, server: { getPort: () => 47820 } })
  const buffer = Buffer.concat([png, Buffer.alloc(1024*1024)])
  const body = { ...input, dataBase64: buffer.toString('base64') }
  const response = await route(req('/agy-panel/api/attachments/upload', body))
  assert.equal(response.status, 200)
  const { attachment } = await response.json()
  assert.ok(!attachment.path)
  const get = await route(req(attachment.url))
  assert.equal(get.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(get.headers.get('cache-control'), 'private, max-age=86400')
  assert.deepEqual(Buffer.from(await get.arrayBuffer()), buffer)
  assert.equal((await route(req('/agy-panel/api/group/send', body))).status, 413)
})
test('group image-only and mixed calls keep local paths out of intranet and history', async t => {
  const { attachments, dir, db } = setup(t)
  const store = createGroupStore(dir, { db })
  const { id: groupId } = store.createGroup({ name:'test', anchorSessionId:'test-anchor', cwd:dir })
  const calls = {}
  const call = key => async args => { calls[key] = args; return { text: 'ok' } }
  const runner = createGroupRunner({ attachments, store, db, autoSeed:false, adapters:{
    deepseek:{ callLocal:call('deepseek') }, gemini:{call:call('gemini')},
    codex:{ call:call('codex') }, relay:{callIntranet:call('relay')},
  } })
  const image = attachments.saveAttachment(input)
  const send = (text, members) => runner.enqueueMessage({ groupId, text, attachments:[image], override:{ members } })
  try {
    const locals = ['deepseek','gemini','codex']
    await send('', locals)
    await runner.waitIdle()
    for (const id of locals) {
      assert.deepEqual(calls[id]?.images, [image.path], id)
      assert.ok(calls[id].prompt.includes(IMAGE_PROMPT))
    }
    const user = store.getGroupDetail(groupId).messages.find(m => m.role === 'user')
    assert.equal(user.text, '')
    assert.equal(user.attachments[0].url, image.url)
    assert.ok(!user.attachments[0].path)
    await assert.rejects(send('', ['ds_intranet']), /仅支持文字/)
    await send('hello', ['codex','ds_intranet'])
    await runner.waitIdle()
    assert.ok(calls.relay.prompt.includes('hello'))
    assert.ok(!calls.relay.prompt.includes(image.path))
    assert.ok(!calls.relay.images && !calls.relay.attachments)
  } finally { runner.stop(); await runner.waitIdle(); await store.flushAll() }
})
test('Codex image flags precede stdin and resume session', () => {
  for (const session_id of [undefined, 'session']) {
    const args = buildExecArgs({ session_id, images:['a','b'] })
    assert.deepEqual(args.slice(args.indexOf('-i')), ['-i','a','-i','b', ...(session_id ? [session_id] : []), '-'])
  }
})
test('Gemini and Codex DMs retain public images and send private paths to mock jobs', async t => {
  const { db, attachments, dir } = setup(t)
  const image = attachments.saveAttachment(input)
  const body = { text:'', attachments:[image], dsh_session_id:'sess-test-1' }
  const calls = []
  const dm = geminiDm({ db, attachments, agy:{call:async opts => { calls.push(opts); return {text:'ok'} }},
    resolve:async () => ({cwd:dir}), prefix:()=>'', complete:()=>{} })
  assert.equal((await dm.route(req('/agy-panel/api/send', body))).status, 200)
  const host = createCodexPanelHost({ db, attachments, bridgeDir:dir, resolveCwdForSession:async () => dir,
    startCodexJob:async opts => { calls.push(opts); return {job_id:'fake'} },
    waitCodexJob:async () => ({status:'completed',final_text:'ok'}), cancelCodexJob:async()=>{} })
  try { await host.send(body) } finally { await host.dispose() }
  assert.equal(calls.length, 2)
  for (const opts of calls) {
    assert.equal(opts.prompt, IMAGE_PROMPT)
    assert.deepEqual(opts.images, [image.path])
  }
  for (const id of ['gemini','codex']) {
    const turn = meta(db, 'dm:'+id).turns['dm:sess-test-1'][0]
    assert.equal(turn.user_text, '')
    assert.equal(turn.attachments[0].url, image.url)
    assert.ok(!turn.attachments[0].path)
  }
})

test('default Gemini stream-json uses full access and a local read_file instruction', async () => {
  const { createGeminiAdapter } = await import('../gateway/adapters/agy-adapter.mjs')
  const { PassThrough } = await import('node:stream')
  const { EventEmitter } = await import('node:events')
  let args
  const agy = createGeminiAdapter({ transport:'stream-json', spawn(bin, argv) {
    args = argv
    const child = Object.assign(new EventEmitter(), { stdout:new PassThrough(), stderr:new PassThrough() })
    setImmediate(() => {
      child.stdout.end('{"event":"result","result":{"response":"ok"}}\n')
      child.emit('close', 0)
    })
    return child
  } })
  try {
    await agy.call({callerKey:'test',cwd:process.cwd(),prompt:'hello',images:['a.png','b.jpg']})
    assert.deepEqual(args.slice(0,5), ['--output-format','stream-json','--dangerously-skip-permissions','--model','gemini-4-neon-high'])
    assert.match(args.at(-1), /hello\n\n.*read_file.*\n- a.png\n- b.jpg$/)
  } finally { agy.dispose() }
})

const fileInput = { roomKey: 'files', name: 'design notes.md', kind: 'file',
  mime: 'text/markdown', dataBase64: Buffer.from('file contents').toString('base64') }

test('uploaded files, native paths and images share a validated six-item limit', t => {
  const { attachments:a, dir } = setup(t)
  const image = a.saveAttachment(input)
  const file = a.saveAttachment(fileInput)
  assert.match(file.fileName, /^[\da-f-]{36}\.md$/)
  for (const suffix of ['js','py','ts','pdf','docx','zip']) {
    const doc = a.saveAttachment({...fileInput,name:'file.'+suffix})
    assert.equal(a.readAttachment(doc.roomKey, doc.fileName).mime, 'application/octet-stream')
  }
  const local = {kind:'local_file',path:path.join(dir,'my file.txt')}
  fs.writeFileSync(local.path,'summary')
  const mixed = [image, file, local, image, file, local]
  const {publicList,imagePaths,filePaths} = a.resolveAttachments(mixed)
  assert.deepEqual(publicList.map(x=>x.kind),mixed.map(x=>x.kind))
  assert.deepEqual(filePaths,[file.path,local.path,file.path,local.path])
  assert.deepEqual(imagePaths,[image.path,image.path])
  assert.ok(!publicList[1].url && !publicList[1].path)
  assert.throws(()=>a.resolveAttachments([...mixed,image]),{code:'INVALID_ATTACHMENT'})
  fs.linkSync(local.path,path.join(dir,'linked.txt'))
  fs.linkSync(file.path,path.join(dir,'linked.md'))
  for(const item of [file,local]) assert.throws(()=>a.resolveAttachments([item]),{code:'INVALID_ATTACHMENT'})
})

test('file validation blocks traversal, unsafe extensions, executable magic, malformed text and oversize', t => {
  const {attachments:a,dir} = setup(t)
  for(const suffix of ['EXE','bat','cmd','ps1','msi','vbs','scr','com','dll','sh','lnk']) {
    const name = 'file.'+suffix
    assert.throws(()=>a.saveAttachment({...fileInput,name}),{code:'INVALID_ATTACHMENT'})
    const p = path.join(dir,name)
    fs.writeFileSync(p,'test')
    assert.throws(()=>a.resolveAttachments([{kind:'local_file',path:p}]),{code:'INVALID_ATTACHMENT'})
  }
  for(const name of ['../a.md','..\\a.md','drive:a','bad\0name','fake.png','file.exe.','file.exe '])
    assert.throws(()=>a.saveAttachment({...fileInput,name}),{code:'INVALID_ATTACHMENT'})
  for(const data of ['MZtest','\x7fELF','a\0b'])
    assert.throws(()=>a.saveAttachment({...fileInput,dataBase64:Buffer.from(data).toString('base64')}),{code:'INVALID_ATTACHMENT'})
  assert.throws(()=>a.saveAttachment({...fileInput,dataBase64:Buffer.alloc(MAX_ATTACHMENT_BYTES+1).toString('base64')}),{status:413})
  const file = a.saveAttachment(fileInput)
  fs.symlinkSync(path.dirname(file.path),path.join(dir,'alias'),'junction')
  for(const p of ['relative.txt',dir+'/alias/'+file.fileName,dir+'/x/../'+file.fileName])
    assert.throws(()=>a.resolveAttachments([{kind:'local_file',path:p}]),{code:'INVALID_ATTACHMENT'})
})

test('group file-only prompts reach three local adapters but never the intranet adapter', async t => {
  const { attachments,dir,db } = setup(t)
  const store = createGroupStore(dir,{db})
  const {id:groupId} = store.createGroup({name:'files',anchorSessionId:'test-anchor',cwd:dir})
  const file = attachments.saveAttachment(fileInput)
  const calls = {}
  const call = id => async args => {calls[id]=args;return {text:'ok'}}
  const runner = createGroupRunner({attachments,store,db,autoSeed:false,adapters:{
    deepseek:{callLocal:call('deepseek')},gemini:{call:call('gemini')},codex:{call:call('codex')},relay:{callIntranet:call('remote')}
  }})
  const send = (text,members)=>runner.enqueueMessage({groupId,text,attachments:[file],override:{members}})
  try {
    const local = ['deepseek','gemini','codex']
    await send('',local)
    await runner.waitIdle()
    for(const id of local) {
      assert.ok(calls[id].prompt.includes(file.path))
      assert.deepEqual(calls[id].images,[])
    }
    await assert.rejects(send('',['ds_intranet']),{code:'TEXT_ONLY'})
    await send('仅文字',['deepseek','ds_intranet'])
    await runner.waitIdle()
    assert.ok(calls.remote.prompt.includes('仅文字') && !calls.remote.prompt.includes(file.path))
    assert.ok(!calls.remote.attachments && !calls.remote.images)
  } finally { runner.stop(); await runner.waitIdle(); await store.flushAll() }
})

test('Gemini and Codex accept plain files without text and keep model-only paths out of message text', async t => {
  const {attachments,dir,db} = setup(t)
  const file = attachments.saveAttachment(fileInput)
  const body = {attachments:[file],dsh_session_id:'files-dm'}
  const calls = []
  const dm = geminiDm({db,attachments,resolve:async()=>({cwd:dir}),prefix:()=>'',complete:()=>{},
    agy:{call:async args=>{calls.push(args);return {text:'ok'}}}})
  assert.equal((await dm.route(req('/agy-panel/api/send',body))).status,200)
  const host = createCodexPanelHost({db,attachments,bridgeDir:dir,resolveCwdForSession:async()=>dir,
    startCodexJob:async args=>{calls.push(args);return {job_id:'mock'}},
    waitCodexJob:async()=>({status:'completed',final_text:'ok'}),cancelCodexJob:async()=>{}})
  try { await host.send(body) } finally {await host.dispose()}
  assert.equal(calls.length,2)
  assert.ok(calls.every(args=>args.prompt.includes(file.path) && !args.images.length))
  for(const id of ['gemini','codex']) {
    const turn = meta(db,'dm:'+id).turns['dm:files-dm'][0]
    assert.equal(turn.user_text,'')
    assert.equal(turn.attachments[0].name,file.name)
  }
})

test('attachment rejects forged display names and removes partial uploads on write failure', t => {
  const { attachments, dir } = setup(t)
  const good = attachments.saveAttachment(input)
  for (const name of ['../label.txt', 'hidden.exe', 'x\ny']) {
    assert.throws(() => attachments.resolveAttachments([{...good,name}]), { code:'INVALID_ATTACHMENT' })
  }
  const write = fs.writeFileSync
  t.mock.method(fs,'writeFileSync', fd => {
    write(fd, Buffer.from('partial'))
    throw new Error('disk full')
  })
  assert.throws(() => attachments.saveAttachment(input), /disk full/)
  assert.deepEqual(fs.readdirSync(path.join(dir,'attachments',input.roomKey)), [good.fileName])
})
