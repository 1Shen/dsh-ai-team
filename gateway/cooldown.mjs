import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

export function agyProbeOptions(source = process.env) {
  const bin = source.DSH_AGY_CLI || source.DSH_AGY_BIN ||
    (source.LOCALAPPDATA ? join(source.LOCALAPPDATA, 'agy', 'bin', 'agy.exe') : 'agy')
  const allowed = /^(?:(?:PATH|SYSTEMROOT|TEMP|TMP|LOCALAPPDATA|APPDATA|USERPROFILE|HTTP_PROXY|HTTPS_PROXY|NO_PROXY|ALL_PROXY|NODE_EXTRA_CA_CERTS)$|AGY_|XDG_|LC_)/i
  const env = Object.fromEntries(Object.entries(source).filter(([key]) => allowed.test(key)))
  return { bin, env }
}
export const DEFAULT_COOLDOWN_MS = 30 * 60 * 1000
export const RESTING_LINES = Object.freeze({
  gemini: Object.freeze(['额度用完了，我先休息到{resetText}。','调研暂停，预计{resetText}回来。','我得歇一会儿，{resetText}再查额度。']),
  codex: Object.freeze(['额度见底，预计{resetText}回来。','先暂停编码，{resetText}再查额度。','这轮额度用完了，我先休息到{resetText}。']),
  deepseek: Object.freeze(['我先休息到{resetText}。','额度用完了，预计{resetText}回来。','暂时限流，{resetText}再试。']),
})
export const BACK_LINES = Object.freeze({
  gemini: Object.freeze(['我回来了，可以继续调研。','额度恢复了，随时叫我。']),
  codex: Object.freeze(['我回来了，可以接着写代码。','额度恢复了，可以继续调试。']),
  deepseek: Object.freeze(['我回来了。','休息结束，可以继续了。']),
})

function latest(values) {
  const dates = values.map(v => new Date(v)).filter(d => d.getUTCFullYear() > 1970)
  return dates.length ? new Date(Math.max(...dates)).toISOString() : null
}
export function parseAgyUsageReset(input, nowMs = Date.now()) {
  let payload = input
  if (typeof input === 'string') {
    try { payload = JSON.parse(input.replace(/^\uFEFF/, '')) } catch { payload = null }
  }
  const groups = payload?.command?.data?.groups
  const buckets = payload?.buckets || (payload?.status === 'SUCCESS' && Array.isArray(groups)
    ? groups.find(g => g?.name === 'Gemini Models')?.buckets : null)
  const get = w => Array.isArray(buckets) && buckets.find(b => b?.id === 'gemini-' + w && (!b.window || b.window === w))
  const week = get('weekly'), short = get('5h')
  const left = b => Number.isFinite(b?.remaining_fraction ?? b?.remainingFraction) ? b.remaining_fraction ?? b.remainingFraction : null
  const empty = [week, short].filter(b => left(b) !== null && left(b) <= 0)
  return { ok: left(week) !== null || left(short) !== null, exhausted: empty.length > 0,
    resetAt: latest(empty.map(b => b.reset_time || b.resetTime)), weeklyRemaining: left(week), fiveHourRemaining: left(short) }
}

export function isQuotaExhaustedError(err) {
  return err?.quotaExhausted === true || /\b429\b|quota|rate[ _-]?limit|usage[ _-]?limit|resource_exhausted|额度.*(?:用完|耗尽)|限流/i
    .test([err?.status, err?.code, err?.message, err?.stderr, typeof err === 'string' ? err : ''].join(' '))
}
export function parseCodexQuotaReset(q, errText = '', nowMs = Date.now()) {
  const empty = [q?.fiveH, q?.weekly].filter(b => Number.isFinite(b?.remainingPct) && b.remainingPct <= 0)
  const exhausted = !!(empty.length || q?.ordinaryUsageAllowed === false || q?.rateLimitReachedType || q?.spendControlReached || isQuotaExhaustedError(errText))
  const stamp = String(errText).match(/\d{4}-\d\d-\d\dT[\d:.]+(?:Z|[+-]\d\d:\d\d)/)?.[0]
  return { exhausted, resetAt: exhausted ? latest(empty.map(b => b.resetsAt)) || latest([stamp]) : null }
}

export function createMemberCooldown({ db, now = Date.now, clock = globalThis, random = Math.random,
  probeGeminiUsage = null, probeCodexQuota = null, onEmitNotice = null } = {}) {
  const states = new Map(), timers = new Map(), jobs = new Map(), origins = new Map()
  let disposed = false
  const online = () => ({ status: 'online', updatedAt: now(), resetAt: null, reason: null })
  const getState = id => ({ ...(states.get(id) || online()) })
  const isResting = id => states.get(id)?.status === 'resting'
  async function probe(provider, err) {
    try {
      if (provider === 'gemini') {
        const { bin, env } = agyProbeOptions()
        const raw = probeGeminiUsage ? await probeGeminiUsage() :
          (await promisify(execFile)(bin, ['usage','--json'], { env, windowsHide:true, timeout:10000 })).stdout
        return parseAgyUsageReset(raw, now())
      }
      if (provider === 'codex' && !probeCodexQuota) return { ok:true, ...parseCodexQuotaReset(null, err?.message, now()) }
      if (provider === 'codex') {
        const q = await probeCodexQuota({force:true})
        return { ok: q?.ok !== false && !q?.stale && [q?.fiveH,q?.weekly].some(b => Number.isFinite(b?.remainingPct)),
          ...parseCodexQuotaReset(q, err?.message, now()) }
      }
      return { ok:true, exhausted:false }
    } catch { return { ok:false, resetAt:provider === 'codex' ? parseCodexQuotaReset(null, err?.message, now()).resetAt : null } }
  }
  function emit(id, back) {
    const { provider, groupId } = origins.get(id)
    const { resetAt, reason } = getState(id)
    const lines = (back ? BACK_LINES : RESTING_LINES)[provider] || (back ? BACK_LINES : RESTING_LINES).deepseek
    const messageText = lines[Math.floor(random()*lines.length)].replace('{resetText}', resetAt ? new Date(resetAt).toLocaleString('zh-CN') : '稍后')
    try {
      Promise.resolve(onEmitNotice?.({ type:back ? 'member_back' : 'member_resting', memberId:id, resetAt, reason, messageText, groupId })).catch(() => {})
    } catch { /* notification failure must not stop recovery */ }
  }
  function rest(id, reset) {
    const at = Date.parse(reset) > now() ? Date.parse(reset) : now() + DEFAULT_COOLDOWN_MS
    states.set(id, { status:'resting', updatedAt:now(), reason:'quota', resetAt:new Date(at).toISOString() })
    db?.prepare('INSERT OR REPLACE INTO cooldowns VALUES(?,?,?,?,?,?)').run(id,'resting','quota',getState(id).resetAt,origins.get(id).groupId || '',new Date(now()).toISOString())
    clock.clearTimeout(timers.get(id))
    const timer = clock.setTimeout(() => checkRecovery(id), Math.min(at-now(), 2147483647))
    timer.unref?.()
    timers.set(id, timer)
  }
  function single(id, fn) {
    if (!jobs.has(id)) jobs.set(id, Promise.resolve().then(fn).finally(() => jobs.delete(id)))
    return jobs.get(id)
  }
  async function reportQuotaError({memberId:id, provider, err, groupId}) {
    if (disposed || isResting(id)) return getState(id)
    origins.set(id,{provider,groupId})
    rest(id,null)
    await single(id, async () => {
      const result = await probe(provider, err)
      if (disposed) return
      rest(id,result.resetAt)
      emit(id,false)
    })
    return getState(id)
  }
  async function checkRecovery(id) {
    if (disposed || !isResting(id)) return false
    return single(id, async () => {
      const reset = getState(id).resetAt
      if (Date.parse(reset) > now()) { rest(id,reset); return false }
      const result = await probe(origins.get(id).provider)
      if (disposed) return false
      if (!result.ok || result.exhausted) { rest(id,result.resetAt); return false }
      clock.clearTimeout(timers.get(id))
      timers.delete(id)
      db?.prepare('DELETE FROM cooldowns WHERE member_id=?').run(id)
      states.set(id,online())
      emit(id,true)
      return true
    })
  }
  function dispose() {
    disposed = true
    for (const timer of timers.values()) clock.clearTimeout(timer)
    timers.clear()
  }
  for (const row of db?.prepare('SELECT * FROM cooldowns').all() || []) {
    origins.set(row.member_id,{provider:row.member_id,groupId:row.group_id})
    rest(row.member_id,row.reset_at)
    if (Date.parse(row.reset_at)<=now()) {
      states.get(row.member_id).resetAt=row.reset_at
      void checkRecovery(row.member_id)
    }
  }
  return { getState, getAllStates:() => Object.fromEntries([...states.keys()].map(id => [id,getState(id)])),
    isResting, reportQuotaError, checkRecovery, dispose }
}
