import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'

export function openDb(file) {
  const db = new DatabaseSync(file)
  try {
    db.exec(`
PRAGMA busy_timeout = 5000;
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS kv_meta (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  id                     TEXT PRIMARY KEY,          -- deepseek | ds_intranet | gemini | codex | custom
  display_name           TEXT NOT NULL,
  nickname               TEXT DEFAULT '',
  provider               TEXT NOT NULL,
  default_channel        TEXT NOT NULL,             -- local | intranet | agy | codex
  supported_channels_json TEXT NOT NULL DEFAULT '[]',
  role_name              TEXT DEFAULT '',
  prompt                 TEXT DEFAULT '',
  keywords_json          TEXT NOT NULL DEFAULT '[]',
  default_model          TEXT DEFAULT '',
  default_effort         TEXT DEFAULT 'auto',
  persona_file           TEXT DEFAULT '',
  allow_personal_memory  INTEGER NOT NULL DEFAULT 1, -- ds_intranet 强制 0
  allow_handoff_auto     INTEGER NOT NULL DEFAULT 0,
  enabled                INTEGER NOT NULL DEFAULT 1,
  default_call           INTEGER NOT NULL DEFAULT 0,
  extra_json             TEXT NOT NULL DEFAULT '{}',
  updated_at             TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id                   TEXT PRIMARY KEY,            -- roomId 或 native:<anchor>
  name                 TEXT NOT NULL,
  kind                 TEXT NOT NULL DEFAULT 'native', -- native | group | hub | clarify
  anchor_session_id    TEXT DEFAULT '',
  last_mode            TEXT NOT NULL DEFAULT 'group',  -- group | deepseek | ds_intranet | gemini | codex
  cwd                  TEXT DEFAULT '',
  archived             INTEGER NOT NULL DEFAULT 0,
  hidden               INTEGER NOT NULL DEFAULT 0,
  config_json          TEXT NOT NULL DEFAULT '{}',  -- autoCall, synthesis, synthesisExecutor, members override, intranetKeywords
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rooms_anchor ON rooms(anchor_session_id);

CREATE TABLE IF NOT EXISTS channels (
  id         TEXT PRIMARY KEY,                      -- "<roomId>:group" 或 "dm:<anchor>:<memberId>"
  room_id    TEXT,                                  -- 群聊绑定 roomId，纯私聊可关联 anchor roomId
  type       TEXT NOT NULL,                         -- group | dm
  member_id  TEXT,                                  -- dm 时为具体 member_id，group 时为 NULL
  anchor_id  TEXT DEFAULT '',
  cwd        TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_channels_room ON channels(room_id);
CREATE INDEX IF NOT EXISTS idx_channels_anchor ON channels(anchor_id, member_id);

CREATE TABLE IF NOT EXISTS messages (
  id               TEXT PRIMARY KEY,
  channel_id       TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  room_id          TEXT DEFAULT '',
  run_id           TEXT DEFAULT '',
  role             TEXT NOT NULL,                   -- user | member | system | external_report
  member_id        TEXT DEFAULT '',
  display_name     TEXT DEFAULT '',
  text             TEXT NOT NULL DEFAULT '',
  thinking_text    TEXT NOT NULL DEFAULT '',        -- 契约 2：独立思考流字段，不与正文混拼
  tool_events_json TEXT NOT NULL DEFAULT '[]',      -- 标准化 tool_call / tool_result 列表
  handoff_json     TEXT,                            -- 解析后的 GROUP_HANDOFF 卡片及触发状态
  meta_json        TEXT NOT NULL DEFAULT '{}',      -- kind:'quota_notice', usage, citations, reportRelPath 等
  created_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_channel_time ON messages(channel_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_room_time ON messages(room_id, created_at);

CREATE TABLE IF NOT EXISTS runs (
  id          TEXT PRIMARY KEY,
  room_id     TEXT NOT NULL,
  channel_id  TEXT NOT NULL,
  request_id  TEXT DEFAULT '',
  status      TEXT NOT NULL,                        -- queued | running | completed | failed | cancelled
  payload_json TEXT NOT NULL DEFAULT '{}',          -- memberRuns, routing reasons, synthesis state
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_runs_room ON runs(room_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  key                 TEXT PRIMARY KEY,             -- "<scope>:<memberId>" 如 "dm:<anchor>:gemini" / "group:<roomId>:codex"
  member_id           TEXT NOT NULL,
  channel_id          TEXT NOT NULL,
  cwd                 TEXT DEFAULT '',
  external_session_id TEXT DEFAULT '',              -- agy conversationId / codex thread_id / DSH sessionId
  model               TEXT DEFAULT '',
  effort              TEXT DEFAULT '',
  sandbox             TEXT DEFAULT '',
  prefix_injected     INTEGER NOT NULL DEFAULT 0,   -- Prompt Cache 护栏：1 表示首轮稳定前缀已注入，本会话不再重写
  status              TEXT NOT NULL DEFAULT 'idle', -- idle | running | failed
  last_error          TEXT DEFAULT '',
  usage_json          TEXT NOT NULL DEFAULT '{}',
  updated_at          TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cooldowns (
  member_id  TEXT PRIMARY KEY,
  state      TEXT NOT NULL DEFAULT 'online',        -- online | resting
  reason     TEXT DEFAULT '',
  reset_at   TEXT,                                  -- ISO 时间或 NULL
  group_id   TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hops (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  trace_id    TEXT NOT NULL,
  from_member TEXT NOT NULL,
  to_member   TEXT NOT NULL,
  hop_index   INTEGER NOT NULL,
  task_hash   TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_hops_trace ON hops(trace_id);

CREATE TABLE IF NOT EXISTS user_memories (
  id              TEXT PRIMARY KEY,
  layer           TEXT NOT NULL,          -- core | bond | journal | rule
  member_id       TEXT NOT NULL DEFAULT '', -- '' 为本地三成员共享；deepseek/gemini/codex 为专属 bond
  category        TEXT NOT NULL DEFAULT '', -- schedule | life | habit | goal | preference | mood | banter
  summary         TEXT NOT NULL,
  importance      INTEGER NOT NULL DEFAULT 3,
  status          TEXT NOT NULL DEFAULT 'active', -- active | superseded | archived
  superseded_by   TEXT NOT NULL DEFAULT '',
  source_channel  TEXT NOT NULL DEFAULT '',
  source_turn_id  TEXT NOT NULL DEFAULT '',
  event_date      TEXT NOT NULL DEFAULT '', -- 本地 YYYY-MM-DD
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_user_memories_active
  ON user_memories(status, layer, member_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_memories_date
  ON user_memories(layer, event_date DESC);

CREATE VIRTUAL TABLE IF NOT EXISTS user_memories_fts USING fts5(
  summary, category,
  content='user_memories', content_rowid='rowid',
  tokenize='unicode61'
);
CREATE TRIGGER IF NOT EXISTS user_memories_fts_ai AFTER INSERT ON user_memories BEGIN
  INSERT INTO user_memories_fts(rowid, summary, category) VALUES (new.rowid, new.summary, new.category);
END;
CREATE TRIGGER IF NOT EXISTS user_memories_fts_ad AFTER DELETE ON user_memories BEGIN
  INSERT INTO user_memories_fts(user_memories_fts, rowid, summary, category)
    VALUES ('delete', old.rowid, old.summary, old.category);
END;
CREATE TRIGGER IF NOT EXISTS user_memories_fts_au AFTER UPDATE ON user_memories BEGIN
  INSERT INTO user_memories_fts(user_memories_fts, rowid, summary, category)
    VALUES ('delete', old.rowid, old.summary, old.category);
  INSERT INTO user_memories_fts(rowid, summary, category) VALUES (new.rowid, new.summary, new.category);
END;

CREATE TABLE IF NOT EXISTS memory_revisions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id    TEXT NOT NULL,              -- 12 位十六进制随机 ID（兼容前端 /^[0-9a-f]{7,40}$/）
  memory_id   TEXT NOT NULL,
  action      TEXT NOT NULL,              -- insert | update | supersede | archive | revert
  before_json TEXT,
  after_json  TEXT,
  reason      TEXT NOT NULL DEFAULT '',
  member_id   TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_memory_revisions_batch
  ON memory_revisions(batch_id, id DESC);

CREATE TABLE IF NOT EXISTS distill_cursors (
  source_key      TEXT PRIMARY KEY,
  last_turn_id    TEXT NOT NULL DEFAULT '',
  last_message_at TEXT NOT NULL DEFAULT '',
  pending_count   INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL
);
`)
    return db
  } catch (err) {
    db.close()
    throw err
  }
}

// A failed outer transaction can also invalidate a mutable document touched
// inside it. Reload those documents only after SQLite has rolled back.
const rollbackListeners = new WeakMap()
export function transaction(db, fn) {
  if (db.isTransaction) return fn()
  db.exec('BEGIN IMMEDIATE')
  const reload = new Set()
  rollbackListeners.set(db, reload)
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    if (db.isTransaction) db.exec('ROLLBACK')
    for (const restore of reload) restore()
    throw err
  } finally {
    rollbackListeners.delete(db)
  }
}
const json = JSON.stringify
const now = () => new Date().toISOString()
export function meta(db,key,value) {
  if (value === undefined) return JSON.parse(db.prepare('SELECT value FROM kv_meta WHERE key=?').get(key)?.value || 'null')
  db.prepare('INSERT OR REPLACE INTO kv_meta VALUES (?,?,?)').run(key,json(value),now())
}
function upsert(db,table,row) {
  const keys = Object.keys(row)
  db.prepare('INSERT OR REPLACE INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...Object.values(row))
}
function channel(db,id,room,type,member,anchor) {
  db.prepare('INSERT OR IGNORE INTO channels(id,room_id,type,member_id,anchor_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
    .run(id,room,type,member,anchor || '',now(),now())
}
export function session(db,key,member,id,external,prefs={},injected=true) {
  upsert(db,'sessions',{key,member_id:member,channel_id:id,external_session_id:external || '',
    cwd:prefs.cwd || '',model:prefs.model || '',effort:prefs.effort || '',sandbox:prefs.sandbox || '',
    prefix_injected:+!!injected,updated_at:now(),usage_json:json(prefs.usage || {})})
}
function message(db,id,room,m) {
  upsert(db,'messages',{id:m.id,channel_id:id,room_id:room,run_id:m.runId || '',role:m.role || 'member',
    member_id:m.memberId || '',display_name:m.displayName || '',text:m.text || '',thinking_text:m.thinkingText || '',
    tool_events_json:json(m.toolEvents || m.timeline || []),handoff_json:json(m.handoff || null),
    meta_json:json(m.attachments?.length ? {...m.meta,attachments:m.attachments} : m.meta || {}),created_at:String(m.createdAt || now())})
}
export function saveDm(db,member,data) {
  transaction(db,()=>{
    meta(db,'dm:'+member,data)
    const dataBindings=data.bindings && typeof data.bindings==='object' ? data.bindings : {}
    const dataTurns=data.turns && typeof data.turns==='object' ? data.turns : {}
    for (const row of db.prepare("SELECT id,anchor_id FROM channels WHERE type='dm' AND room_id IS NULL AND member_id=?").all(member)) {
      const key='dm:'+row.anchor_id
      if (!dataBindings[key] && !dataTurns[key]?.length) {
        db.prepare('DELETE FROM sessions WHERE key=?').run(row.id)
        db.prepare('DELETE FROM channels WHERE id=?').run(row.id)
      }
    }
    for (const k of new Set([...Object.keys(dataBindings),...Object.keys(dataTurns)])) {
      if(!dataBindings[k] && !dataTurns[k]?.length)continue
      const anchor = k.replace(/^dm:/,'')
      const id = 'dm:'+anchor+':'+member
      const b = dataBindings[k] && typeof dataBindings[k]==='object' ? dataBindings[k] : {}
      channel(db,id,null,'dm',member,anchor)
      const external = b.codex_session_id || b.thread_id || b.conversation_id
      session(db,id,member,id,external,{...b,...data.prefs?.[k]},!!external)
      for (const t of Array.isArray(dataTurns[k]) ? dataTurns[k] : []) {
        if (!t || typeof t !== 'object') continue
        const key = id+':'+(t.id || t.turn_id)
        message(db,id,'',{id:key+':user',text:t.user_text,attachments:t.attachments,role:'user',createdAt:t.created_at})
        message(db,id,'',{id:key,text:t.reply_text || t.response,memberId:member,timeline:t.timeline,createdAt:t.finished_at})
      }
    }
  })
}
export function saveDocument(db,key,data) {
  transaction(db,()=>{
    meta(db,'doc:'+key,data)
    if (key==='employees') {
      db.exec('DELETE FROM employees')
      for (const e of data.employees) upsert(db,'employees',{id:e.id,display_name:e.displayName || e.id,
        provider:e.provider || e.id,default_channel:e.defaultChannel || 'local',supported_channels_json:json(e.supportedChannels || []),
        role_name:e.defaultRoleName || '',prompt:e.defaultPrompt || '',keywords_json:json(e.keywords || []),
        default_model:e.defaultModel || '',default_effort:e.defaultEffort || 'auto',persona_file:e.personaFile || '',
        allow_personal_memory:+(e.id!=='ds_intranet' && e.allowPersonalMemory!==false),enabled:+(e.enabled!==false),
        allow_handoff_auto:+!!e.allowHandoffAuto,default_call:+!!e.defaultCall,extra_json:json(e),updated_at:now()})
    } else if (key==='rooms-index') {
      const ids = new Set(data.groups.map(g=>g.id))
      for (const {id} of db.prepare('SELECT id FROM rooms').all()) if (!ids.has(id)) {
        for (const table of ['channels','runs']) db.prepare('DELETE FROM '+table+' WHERE room_id=?').run(id)
        db.prepare('DELETE FROM sessions WHERE channel_id=?').run(id+':group')
        db.prepare('DELETE FROM rooms WHERE id=?').run(id)
        db.prepare('DELETE FROM kv_meta WHERE key=?').run('doc:'+id)
      }
      for (const g of Array.isArray(data.groups) ? data.groups : []) {
        if (!g || typeof g !== 'object' || !g.id) continue
        const id = g.id+':group'
        upsert(db,'rooms',{id:g.id,name:g.name || g.id,kind:g.kind || 'group',anchor_session_id:g.anchorSessionId || '',
          cwd:g.cwd || '',last_mode:g.lastMode || 'group',archived:+!!g.archived,hidden:+!!g.hidden,
          config_json:json(g),created_at:String(g.createdAt || now()),updated_at:String(g.updatedAt || now())})
        channel(db,id,g.id,'group',null,g.anchorSessionId)
        for (const member of new Set([...Object.keys(g.memberSessions || {}),...Object.keys(g.promptStates || {})])) {
          const k = 'group:'+g.id+':'+member
          const old = db.prepare('SELECT * FROM sessions WHERE key=?').get(k)
          const value = g.memberSessions?.[member]
          session(db,k,member,id,typeof value==='string'?value:value?.sessionId || old?.external_session_id,
            old ? {...old,cwd:g.cwd || old.cwd,usage:JSON.parse(old.usage_json || '{}')} : g,
            old?.prefix_injected || g.promptStates?.[member]?.injected)
        }
      }
    } else {
      const id = key+':group'
      channel(db,id,key,'group',null,'')
      // Keep room-local DMs out of the group projection. Standalone panel
      // channels have NULL room_id and are synchronized separately in saveDm.
      db.prepare('DELETE FROM messages WHERE room_id=?').run(key)
      db.prepare("DELETE FROM channels WHERE room_id=? AND type='dm'").run(key)
      db.prepare('DELETE FROM runs WHERE room_id=?').run(key)
      for (const m of Array.isArray(data.messages) ? data.messages : []) {
        if (!m || typeof m.id !== 'string' || !m.id) continue
        const scope = m.channelId || 'group'
        if (scope === 'group') message(db,id,key,m)
        else if (/^dm:[a-z][a-z0-9_-]{1,30}$/.test(scope)) {
          const privateId = key + ':' + scope
          channel(db,privateId,key,'dm',scope.slice(3),'')
          message(db,privateId,key,m)
        }
      }
      const runValues = Array.isArray(data.runs) ? data.runs : (data.runs && typeof data.runs === 'object' ? Object.values(data.runs) : [])
      for (const r of runValues) if (r && typeof r === 'object' && typeof r.id === 'string' && r.id) upsert(db,'runs',{id:r.id,room_id:key,channel_id:id,
        request_id:r.requestId || '',status:r.status || 'done',payload_json:json(r),created_at:String(r.createdAt || now()),updated_at:now()})
    }
  })
}
export function sqlDocuments(db) {
  return (file,defaults) => {
    const key = path.basename(file,'.json')
    const read = () => meta(db,'doc:'+key) || defaults()
    let data = read()
    function reload() { data = read() }
    function touch() {
      const outer = rollbackListeners.get(db)
      if (outer) outer.add(reload)
      try { saveDocument(db,key,data) }
      catch (err) {
        if (!outer) reload()
        throw err
      }
    }
    return {get:()=>data,set(next){data=next;touch()},touch,flush:async()=>{},corruptBackupPath:()=>null,isWriteProtected:()=>false}
  }
}
