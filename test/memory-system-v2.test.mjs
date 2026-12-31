import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openDb, meta } from '../gateway/db.mjs'
import { createMcp } from '../gateway/mcp-server.mjs'
import { createCodexAdapter, createGeminiAdapter } from '../gateway/adapters.mjs'
import { createUserMemoryDistiller, searchMemories } from '../gateway/memory-distiller.mjs'
import { insertMemory, day } from '../gateway/memory-store.mjs'

const ts = new Date(2026,11,31,12).getTime()
const plan = data => JSON.stringify({ summary: '整理偏好', ...data })
const turn = memberId => ({ memberId, sourceKey: 'dm:' + memberId, turnId: 'one', userText: '喜欢安静', assistantText: '知道啦' })
function setup(t, options = {}) {
  const db = openDb(':memory:')
  const d = createUserMemoryDistiller({ db, now: () => ts, startupConsolidateDelayMs: null,
    callLlm: async () => plan({ userCoreAppend: [] }), memberCallers: {}, ...options })
  t.after(async () => { await d.dispose(); db.close() })
  const seed = (layer, summary, memberId = '', more = {}) => insertMemory(db, { layer, summary, memberId, nowMs: ts, ...more })
  const rows = () => db.prepare('SELECT * FROM user_memories ORDER BY rowid').all()
  const cursors = () => db.prepare('SELECT source_key FROM distill_cursors ORDER BY source_key').all().map(r => r.source_key)
  return { db, d, seed, rows, cursors }
}

test('shared and personal cursors, sleeping and failed calls retry only the original owner', async t => {
  let resting = true
  const calls = []
  const own = id => async ({input}) => {
    calls.push(id)
    if (id === 'gemini' && resting) throw Error('timeout')
    const { memberId, turns } = JSON.parse(input)
    assert.equal(memberId, id)
    assert.equal(turns[0].userText.length, 1200)
    return plan({ bondAppend: [id], userCoreAppend: ['wrong'], journalEntries: ['wrong'] })
  }
  const { d, cursors } = setup(t, { canDistillMember: id => id !== 'codex' || !resting,
    memberCallers: { codex: own('codex'), gemini: own('gemini'), deepseek: own('deepseek') },
    callLlm: async () => {
      calls.push('shared')
      return plan({ userCoreAppend: [{ text: '共同', importance: 99 }], bondAppend: ['wrong'], journalEntries: ['今日'] })
    } })
  for (const id of ['codex','gemini','deepseek','ds_intranet']) d.recordTurn({ ...turn(id), userText: '文'.repeat(1800) })
  await d.flushNow()
  assert.deepEqual(cursors(), ['bond:deepseek:dm:deepseek','shared:dm:codex','shared:dm:deepseek','shared:dm:gemini'])
  assert.deepEqual(calls, ['shared','shared','gemini','shared','deepseek'])
  resting = false
  await d.flushNow()
  assert.deepEqual(calls.slice(5), ['codex','gemini'])
  assert.equal(cursors().length, 6)
  const { counts, sections, stats } = await d.getSummary()
  assert.equal(counts.total, 5)
  assert.equal(sections.core[0].importance, 5)
  assert.deepEqual(stats.activeBonds, { deepseek: 1, gemini: 1, codex: 1 })
  for (const [id, entries] of Object.entries(sections.bonds)) assert.equal(entries[0].summary, id)
})

test('references are local to the exact input, invalid write rolls back its entire scope', async t => {
  let sent
  const { d, seed, rows, cursors } = setup(t, { memberCallers: { gemini: async ({input}) => {
    sent = JSON.parse(input)
    return plan({ bondUpdate: [{ ref: 1, text: '修改' }], bondArchive: [2] })
  } } })
  seed('bond','自己','gemini')
  seed('bond','别人','codex')
  seed('core','共享')
  d.recordTurn(turn('gemini'))
  await d.flushNow()
  assert.deepEqual(sent.existing, ['[1] 自己（重要度 3）'])
  assert.deepEqual(rows().map(r => r.summary), ['自己','别人','共享'])
  assert.deepEqual(cursors(), ['shared:dm:gemini'])
})

test('journal review waits on failure, promotes and archives only older dates, undo and re-archive stay searchable', async t => {
  const dir = mkdtempSync(join(tmpdir(),'memory-mirror-'))
  t.after(() => rmSync(dir, {recursive:true,force:true}))
  let fail = true
  const { d, db, seed } = setup(t, { exportDir: dir, callLlm: async ({input}) => {
    assert.deepEqual(JSON.parse(input).journal, [[day(ts,8),'偏爱清晨散步']])
    if (fail) throw Error('offline')
    return plan({ promoteCore: ['喜欢晨练'] })
  } })
  seed('journal','偏爱清晨散步','',{ eventDate: day(ts,8) })
  seed('journal','近期','',{ eventDate: day(ts,7) })
  await d.consolidateNow()
  assert.equal((await d.getSummary()).stats.activeJournal, 2)
  fail = false
  await d.consolidateNow()
  const { stats, commits, sections } = await d.getSummary()
  assert.equal(stats.activeJournal, 1)
  assert.equal(stats.activeCore, 1)
  assert.equal(stats.archivedTotal, 1)
  assert.equal(sections.archivedJournal[0].eventDate,day(ts,8))
  assert.match(commits[0].message,/^consolidate\(journal\)/)
  assert.match(readFileSync(join(dir,'journal','2026-12.md'),'utf8'),/〔归档〕偏爱/)
  const query = {db, query:'爱 晨'}
  assert.deepEqual(searchMemories(query), [])
  assert.equal(searchMemories({...query,includeArchived:true}).length, 1)
  await d.revertCommit(commits[0].hash)
  assert.equal((await d.getSummary()).stats.archivedTotal, 0)
  assert.equal(searchMemories({ db, query:'晨练', includeArchived:true }).length, 0)
  await d.consolidateNow()
  assert.equal(searchMemories({...query,includeArchived:true})[0].status, 'archived')
})

test('automatic merge and undo restore exact before-images for insert, supersede, archive and importance', async t => {
  let calls = 0
  const { db, d, seed, rows } = setup(t, { callLlm: async () => {
    calls++
    return plan({ coreUpdate: [{ref:1,text:'喜欢早起散步',importance:0},{ref:3,text:'习惯3',importance:5}], coreArchive:[2] })
  } })
  for (let i=1;i<=24;i++) seed('core','习惯'+i)
  seed('rule','规则')
  const before = rows()
  await d.consolidateNow()
  await d.consolidateNow()
  assert.equal(calls, 1)
  const after = rows()
  assert.equal(after[0].status,'superseded')
  assert.equal(after[0].superseded_by,after.at(-1).id)
  assert.equal(after[1].status,'archived')
  assert.equal(after[2].importance,5)
  assert.equal(after.at(-1).importance,1)
  assert.ok(meta(db,'memory_consolidate_at:core'))
  const [{ hash }] = (await d.getSummary()).commits
  assert.equal((await d.revertCommit(hash)).reverted,4)
  assert.deepEqual(rows().slice(0,before.length),before)
  assert.equal((await d.getSummary()).commits[0].reverted,true)
  await assert.rejects(d.revertCommit(hash),/already reverted/)
})

for (const [layer, member, size] of [['core','',22], ['bond','gemini',12]]) {
  test(layer + ' merge can reuse archived wording and restore all original rows on undo', async t => {
    const review = async () => plan({
      [layer + 'Update']: [{ ref:1, text:'习惯2', importance:4 }],
      [layer + 'Archive']: [2],
    })
    const { d, seed, rows, db } = setup(t, { callLlm: review, memberCallers: { gemini:review } })
    for (let i=1;i<=size;i++) seed(layer,'习惯'+i,member)
    const before = rows()
    await d.consolidateNow(member || 'shared')
    const after = rows()
    assert.equal(after[0].status,'superseded')
    assert.equal(after[1].status,'archived')
    assert.equal(after[0].superseded_by,after.at(-1).id)
    assert.equal(after.at(-1).importance,4)
    assert.equal(after.at(-1).summary,before[1].summary)
    assert.equal(after.filter(r => r.status === 'active').length,size-1)
    const { commits } = await d.getSummary()
    assert.equal(commits.length,1)
    assert.equal((await d.revertCommit(commits[0].hash)).reverted,3)
    assert.deepEqual(rows().filter(r => r.status === 'active'),before)
    assert.equal(rows().at(-1).status,'archived')
    assert.deepEqual(searchMemories({db, memberId:member, query:'习惯2', includeArchived:true})
      .filter(r => r.summary === '习惯2').map(r => r.id),[before[1].id])
  })
}

test('bond fuse rejects destructive review without moving clock, subsequent valid owner-only review succeeds', async t => {
  let unsafe = true
  const { db, d, seed, rows } = setup(t,{ memberCallers: {codex: async () => plan(unsafe ?
    { bondArchive: Array.from({length:11},(_,i)=>i+1) } :
    { bondUpdate:[{ref:1,text:'我的新印象'}],bondArchive:[2] })} })
  for (let i=1;i<=12;i++) seed('bond','印象'+i,'codex')
  const before = rows()
  await d.consolidateNow()
  assert.deepEqual(rows(),before)
  assert.equal(meta(db,'memory_consolidate_at:bond:codex'),null)
  assert.equal((await d.getSummary()).commits.length,0)
  unsafe = false
  await d.consolidateNow()
  assert.equal(rows()[0].status,'superseded')
  assert.equal(rows().at(-1).member_id,'codex')
  assert.equal((await d.getSummary()).stats.activeBonds.codex,11)
})

test('MCP defaults to shared, filters archived and superseded, rejects spoofing and intranet before SQL', async t => {
  const { db, seed } = setup(t)
  seed('core','喜欢安静 100%')
  seed('bond','喜欢安静的清晨','gemini')
  seed('bond','安静的清晨','codex')
  seed('journal','安静的夜晚')
  seed('rule','旧的安静')
  db.exec("UPDATE user_memories SET status='archived' WHERE layer='journal'; UPDATE user_memories SET status='superseded' WHERE layer='rule'")
  const invoke = createMcp(db)
  const search = (args, id='codex') => invoke('search_user_memory',{query:'安静',...args},id)
  assert.equal((await search({})).memories.length,1)
  const result = await search({member_id:'codex',include_archived:true})
  assert.deepEqual(result.memories.map(r => r.layer),['bond','core','journal'])
  assert.equal((await search({query:'静 晨',member_id:'gemini'},'gemini')).memories[0].memberId,'gemini')
  assert.equal((await search({query:'%'})).memories.length,1)
  for (const id of ['ds_intranet','unknown','']) await assert.rejects(search({},id),{code:'INVALID_MEMORY_ARGS'})
  for (const args of [{member_id:'gemini'},{member_id:'ds_intranet'},{query:' '},{limit:0},{query:'x'.repeat(121)}])
    await assert.rejects(search(args),{code:'INVALID_MEMORY_ARGS'})
  assert.deepEqual(searchMemories({db:{}, memberId:'ds_intranet',query:'x'}),[])
})

function fakeCli(events) {
  const child = Object.assign(new EventEmitter(), {stdin:new PassThrough(), stdout:new PassThrough(), stderr:new PassThrough(),
    kill() { this.killed = true } })
  return { child, spawn(bin, args, options) {
    Object.assign(child,{bin,args,options})
    if (events) queueMicrotask(() => {
      for (const event of events) child.stdout.write(JSON.stringify(event)+'\n')
      child.stdout.end()
      child.emit('close',0)
    })
    return child
  } }
}

test('isolated CLI calls use temp cwd, read-only options, no session, lock or UI activity', async t => {
  const {db} = setup(t)
  const a = fakeCli([{result:{response:'gemini'}}])
  const b = fakeCli([{type:'item.completed',item:{type:'agent_message',text:'codex'}}])
  let ui = 0
  const agy = createGeminiAdapter({db,spawn:a.spawn,emit:()=>ui++})
  const codex = createCodexAdapter({spawn:b.spawn,onEvent:()=>ui++})
  const input = {system:'rule',input:'data'}
  assert.equal(await agy.distill(input),'gemini')
  assert.equal(await codex.distill(input),'codex')
  for (const { child } of [a,b]) {
    assert.equal(child.options.cwd,tmpdir())
    assert.equal(child.options.env.TEAM_MEMORY_MEMBER,'disabled')
    assert.ok(child.args.includes('--sandbox'))
    assert.ok(!child.args.includes('--conversation') && !child.args.includes('--dangerously-skip-permissions'))
  }
  assert.ok(a.child.args.includes('--print=rule\n\ndata'))
  for (const flag of ['--ephemeral','read-only','--skip-git-repo-check','--no-subagents','--json','-'])
    assert.ok(b.child.args.includes(flag))
  assert.equal(b.child.stdin.read().toString(),'rule\n\ndata')
  assert.equal(b.child.stdin.writableEnded,true)
  assert.equal(ui,0)
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sessions').get().n,0)
})

test('distillation quota, timeout and cancellation fail closed', async () => {
  for (const adapter of [createCodexAdapter,createGeminiAdapter]) {
    const cli = fakeCli([{type:'error',message:'quota exhausted'}])
    const req = {system:'test',input:'sample'}
    await assert.rejects(adapter({spawn:cli.spawn}).distill(req),{quotaExhausted:true})
    const blocked = fakeCli()
    await assert.rejects(adapter({spawn:blocked.spawn}).distill({...req,timeoutMs:10}),/timeout/)
    assert.ok(blocked.child.killed)
    const ac = new AbortController()
    const pending = adapter({spawn:fakeCli().spawn}).distill({...req,signal:ac.signal})
    ac.abort()
    await assert.rejects(pending,/cancelled/)
  }
})

test('startup review uses one unref timer, chunks a large store and commits all pages together', async t => {
  let trigger, unref = 0, fail = true
  const clock = {
    setTimeout(fn, ms) {
      assert.equal(ms,30000)
      trigger = fn
      return { unref() { unref++ } }
    },
    clearTimeout() {},
  }
  const batches = []
  const { d, seed, rows, db } = setup(t, { clock, startupConsolidateDelayMs: 30000,
    callLlm: async ({ input }) => {
      assert.ok(input.length <= 11000)
      batches.push(JSON.parse(input).existing.length)
      if (fail && batches.length === 2) throw Error('offline')
      return plan({ coreArchive:[1] })
    } })
  for (let i=0;i<24;i++) seed('core','长'.repeat(800)+i)
  await d.ensureInit()
  await d.ensureInit()
  assert.equal(unref,1)
  trigger()
  await d.flushNow()
  assert.equal(batches.length,2)
  assert.ok(rows().every(r => r.status === 'active'))
  assert.equal(meta(db,'memory_consolidate_at:core'),null)
  fail = false
  await d.consolidateNow()
  assert.equal(batches.slice(2).reduce((a,b)=>a+b,0),24)
  const { stats, commits } = await d.getSummary()
  assert.equal(stats.archivedTotal,2)
  assert.equal(commits.length,1)
  await d.revertCommit(commits[0].hash)
  assert.ok(rows().every(r => r.status === 'active'))
})

test('post-batch reviews honor weekly lower threshold and skip sleeping owners', async t => {
  const calls = []
  const { db, d, seed } = setup(t, {
    canDistillMember: () => false,
    memberCallers:{ gemini:async () => calls.push('wrong') },
    callLlm: async ({input}) => {
      calls.push(JSON.parse(input).turns.length ? 'turn' : 'review')
      return plan({ userCoreAppend:[] })
    } })
  for (let i=0;i<12;i++) {
    seed('core','日常'+i)
    seed('bond','默契'+i,'gemini')
  }
  meta(db,'memory_consolidate_at:core',new Date(ts-6*86400000).toISOString())
  await d.consolidateNow()
  assert.deepEqual(calls,[])
  meta(db,'memory_consolidate_at:core',new Date(ts-7*86400000).toISOString())
  d.recordTurn(turn('gemini'))
  await d.flushNow()
  await d.flushNow()
  assert.deepEqual(calls,['turn','review'])
})
