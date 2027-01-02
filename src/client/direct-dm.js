import { MEMBER_DEFAULT_NAMES } from '../../gateway/route-policy.mjs'
import React from 'react'
import { getJsonSameOrigin, postJsonRemote } from './api.js'

const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef

export const DIRECT_DM_EMPLOYEES = ['deepseek', 'gemini', 'codex', 'ds_intranet']
export const DIRECT_DM_LIST_URL = '/agy-panel/api/direct-dm/list'
export const DIRECT_DM_ENSURE_URL = '/agy-panel/api/direct-dm/ensure'
export const DIRECT_DM_NAMES = MEMBER_DEFAULT_NAMES

export function directDmName(employeeId) {
  return DIRECT_DM_NAMES[employeeId] || String(employeeId || '')
}

export function directDmAnchor(employeeId, items) {
  if (employeeId === 'gemini') return 'direct-gemini'
  if (employeeId === 'codex') return 'direct-codex'
  if (employeeId === 'ds_intranet') return 'direct-intranet'
  const list = Array.isArray(items) ? items : []
  const row = list.find(function (x) { return x && x.employee_id === employeeId })
  return row && typeof row.anchor_session_id === 'string' ? row.anchor_session_id : ''
}

export function useDirectDm(active) {
  const [state, setState] = useState({ items: [], loading: true, error: '' })
  const [nonce, setNonce] = useState(0)
  const seqRef = useRef(0)
  useEffect(function () {
    if (!active) return undefined
    const seq = ++seqRef.current
    Promise.resolve().then(function () { return getJsonSameOrigin(DIRECT_DM_LIST_URL) }).then(function (json) {
      if (seq !== seqRef.current) return
      const items = Array.isArray(json && json.items) ? json.items.filter(function (x) { return x && DIRECT_DM_EMPLOYEES.includes(x.employee_id) }) : []
      setState({ items: items, loading: false, error: '' })
    }, function (err) {
      if (seq !== seqRef.current) return
      const msg = err && typeof err.serverMessage === 'string' && err.serverMessage ? err.serverMessage.slice(0, 160) : ''
      setState(function (prev) { return { items: prev.items, loading: false, error: msg || 'direct-dm-list-failed' } })
    })
    return function () { seqRef.current += 1 }
  }, [active, nonce])
  const reload = function () { setNonce(function (v) { return v + 1 }) }
  const ensure = function (employeeId, opts) {
    const body = { employee_id: employeeId }
    if (opts && opts.reset === true) body.reset = true
    return postJsonRemote(DIRECT_DM_ENSURE_URL, body).then(function (json) {
      if (json && typeof json.anchor_session_id === 'string') {
        setState(function (prev) {
          const items = Array.isArray(prev.items) ? prev.items.slice() : []
          const next = {
            employee_id: employeeId,
            display_name: directDmName(employeeId),
            anchor_session_id: json.anchor_session_id,
            cwd: typeof json.cwd === 'string' ? json.cwd : '',
            running: false,
            updated_at: new Date().toISOString(),
          }
          const idx = items.findIndex(function (x) { return x && x.employee_id === employeeId })
          if (idx >= 0) items[idx] = Object.assign({}, items[idx], next)
          else items.push(next)
          return Object.assign({}, prev, { items: items, loading: false, error: '' })
        })
      }
      return json
    })
  }
  return { items: state.items, loading: state.loading, error: state.error, reload: reload, ensure: ensure }
}
