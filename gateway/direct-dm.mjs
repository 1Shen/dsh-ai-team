import { MEMBER_DEFAULT_NAMES, channelDisplayName, memberDefaultChannel } from './route-policy.mjs'
// True private chats: one persistent dedicated workspace per employee.
// DeepSeek uses a real DSH native session anchor persisted in SQLite; the
// other three use fixed virtual anchors that never create empty host sessions.
import fs from 'node:fs'
import path from 'node:path'
import { meta } from './db.mjs'

export const DIRECT_DM_EMPLOYEES = ['deepseek', 'gemini', 'codex', 'ds_intranet']
export const DIRECT_DM_META_KEY = 'direct-dms'
const VIRTUAL_ANCHORS = { gemini: 'direct-gemini', codex: 'direct-codex', ds_intranet: 'direct-intranet' }

export function dmWorkspaceDir(groupDir, employeeId) {
  return path.join(groupDir, 'dm-workspaces', employeeId)
}

export function createDirectDm({ db, groupDir, createSession = null, now = Date.now } = {}) {
  function readState() {
    let raw = null
    try { raw = meta(db, DIRECT_DM_META_KEY) } catch { raw = null }
    const ds = raw && raw.deepseek && typeof raw.deepseek === 'object'
      && typeof raw.deepseek.anchorSessionId === 'string' && raw.deepseek.anchorSessionId
      ? { anchorSessionId: raw.deepseek.anchorSessionId, cwd: typeof raw.deepseek.cwd === 'string' ? raw.deepseek.cwd : '', updatedAt: Number(raw.deepseek.updatedAt) || 0 }
      : null
    const retired = Array.isArray(raw && raw.retiredAnchorIds)
      ? raw.retiredAnchorIds.filter((x, i, arr) => typeof x === 'string' && x && arr.indexOf(x) === i)
      : []
    return { deepseek: ds, retiredAnchorIds: retired }
  }
  function writeState(state) {
    meta(db, DIRECT_DM_META_KEY, {
      deepseek: state.deepseek ? { anchorSessionId: state.deepseek.anchorSessionId, cwd: state.deepseek.cwd, updatedAt: state.deepseek.updatedAt } : null,
      retiredAnchorIds: state.retiredAnchorIds,
    })
  }
  function ensureDir(employeeId) {
    const dir = dmWorkspaceDir(groupDir, employeeId)
    fs.mkdirSync(dir, { recursive: true })
    return dir
  }
  function resolveAnchor(sessionId) {
    const id = typeof sessionId === 'string' ? sessionId.trim() : ''
    if (!id) return null
    for (const emp of ['gemini', 'codex', 'ds_intranet']) {
      if (VIRTUAL_ANCHORS[emp] === id) {
        return { id, cwd: ensureDir(emp), title: MEMBER_DEFAULT_NAMES[emp], employeeId: emp, direct: true, virtual: true }
      }
    }
    const ds = readState().deepseek
    if (ds && ds.anchorSessionId === id) {
      return { id, cwd: ensureDir('deepseek'), title: MEMBER_DEFAULT_NAMES.deepseek, employeeId: 'deepseek', direct: true }
    }
    return null
  }
  function list({ isRunning = null } = {}) {
    const state = readState()
    const items = DIRECT_DM_EMPLOYEES.map(employeeId => {
      const channel = memberDefaultChannel(employeeId)
      const cwd = ensureDir(employeeId)
      let anchor = VIRTUAL_ANCHORS[employeeId] || ''
      let updatedAt = 0
      if (employeeId === 'deepseek') {
        if (state.deepseek) {
          anchor = state.deepseek.anchorSessionId
          updatedAt = state.deepseek.updatedAt || 0
        }
      }
      let running = false
      try { if (typeof isRunning === 'function') running = !!isRunning(employeeId, anchor) } catch { running = false }
      return {
        employee_id: employeeId,
        channel, channel_label: channelDisplayName(channel, employeeId),
        display_name: MEMBER_DEFAULT_NAMES[employeeId],
        anchor_session_id: anchor,
        cwd: employeeId === 'deepseek' && state.deepseek && state.deepseek.cwd ? state.deepseek.cwd : cwd,
        running,
        updated_at: updatedAt ? new Date(updatedAt).toISOString() : null,
      }
    })
    return { ok: true, items }
  }
  async function ensure(body = {}) {
    const employeeId = typeof body.employee_id === 'string' ? body.employee_id.trim() : ''
    if (!DIRECT_DM_EMPLOYEES.includes(employeeId)) {
      throw Object.assign(new Error('未知员工。'), { status: 400, code: 'INVALID_EMPLOYEE' })
    }
    const cwd = ensureDir(employeeId)
    const reset = body.reset === true
    if (employeeId !== 'deepseek') {
      return { ok: true, employee_id: employeeId, anchor_session_id: VIRTUAL_ANCHORS[employeeId], cwd, reset }
    }
    const state = readState()
    let entry = state.deepseek ? { ...state.deepseek, cwd } : null
    if (!entry || reset) {
      if (typeof createSession !== 'function') {
        throw Object.assign(new Error('本机会话服务暂不可用。'), { status: 503, code: 'SESSION_UNAVAILABLE' })
      }
      let created = null
      try { created = await createSession(cwd) } catch { created = null }
      const sid = typeof created === 'string' ? created : (created && (created.sessionId || created.session_id))
      if (typeof sid !== 'string' || !sid) {
        throw Object.assign(new Error('创建真私聊会话失败，请稍后重试。'), { status: 503, code: 'SESSION_CREATE_FAILED' })
      }
      const retired = state.retiredAnchorIds.slice()
      if (entry && entry.anchorSessionId && entry.anchorSessionId !== sid && !retired.includes(entry.anchorSessionId)) retired.push(entry.anchorSessionId)
      entry = { anchorSessionId: sid, cwd, updatedAt: now() }
      writeState({ deepseek: entry, retiredAnchorIds: retired })
    } else if (entry.cwd !== cwd) {
      entry = { ...entry, cwd }
      writeState({ deepseek: entry, retiredAnchorIds: state.retiredAnchorIds })
    }
    return { ok: true, employee_id: 'deepseek', anchor_session_id: entry.anchorSessionId, cwd, reset }
  }
  function hiddenSessionIds() {
    const state = readState()
    const out = []
    if (state.deepseek && state.deepseek.anchorSessionId) out.push(state.deepseek.anchorSessionId)
    for (const id of state.retiredAnchorIds) if (!out.includes(id)) out.push(id)
    return out
  }
  return { list, ensure, resolveAnchor, hiddenSessionIds }
}
