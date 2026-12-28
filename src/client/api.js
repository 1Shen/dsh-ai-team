// v2.1 remote POST helper. Only same-origin /dsh-relay/api/*; every POST
// carries content-type JSON + the non-simple x-dsh-employee-center header.
// Error extraction priority: json.message > json.error > controlled fallback.
export function postJsonRemote(url, body) {
  const init = {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify(body || {}),
  }
  return requestRemoteJson(url, init, 'remote api error')
}

function requestRemoteJson(url, init, errorLabel) {
  return fetch(url, init).then(function (res) {
    return res.json().catch(function () { return null }).then(function (json) {
      if (!res.ok || !json || json.ok !== true) {
        const err = new Error(errorLabel)
        err.name = 'RemoteApiError'
        err.status = res.status
        let message = ''
        if (json) {
          if (typeof json.message === 'string' && json.message) message = json.message
          else if (typeof json.error === 'string' && json.error) message = json.error
        }
        err.serverMessage = message ? message.slice(0, 300) : ''
        err.code = json && typeof json.code === 'string' && json.code
          ? json.code
          : (json && typeof json.error === 'string' ? json.error : '')
        throw err
      }
      return json
    })
  }).catch(function (e) {
    if (e && (e.name === 'RemoteApiError' || e.name === 'AbortError')) throw e
    const err = new Error('network')
    err.name = 'RemoteNetworkError'
    err.serverMessage = ''
    throw err
  })
}

export function remoteErrorText(t, err, fallbackKey) {
  if (err && typeof err.serverMessage === 'string' && err.serverMessage) return err.serverMessage.slice(0, 300)
  return t(fallbackKey)
}

// Connectivity-related failures (and the explicit offline/unconfigured
// guards) should trigger an immediate local snapshot reload so the topbar
// offline pill/status follows the backend cache; ordinary validation
// errors (400 BAD_REQUEST etc.) must not cause extra network calls.
export function remoteErrorNeedsRefresh(err) {
  if (!err) return false
  if (err.name === 'RemoteNetworkError') return true
  if (err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504) return true
  const code = typeof err.code === 'string' ? err.code.toUpperCase() : ''
  return code === 'REMOTE_UNAVAILABLE' || code === 'NOT_CONFIGURED' || code === 'OFFLINE' || code === 'REMOTE_OFFLINE'
}
export function getJsonSameOrigin(url, signal) {
  const init = { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } }
  if (signal) init.signal = signal
  return requestRemoteJson(url, init, 'group api error')
}
export const ERROR_TEXT_KEYS = {
  MESSAGE_TOO_LONG: 'errTooLong',
  SESSION_UNAVAILABLE: 'errUnavailable',
  RELAY_BUSY: 'errRelayBusy',
  RELAY_UNAVAILABLE: 'errRelayUnavailable',
  EMPTY_MESSAGE: 'errEmpty',
  NO_ACTIVE_TURN: 'errNoActive',
  NOT_OWNER: 'errNotOwner',
}

export function makeApiError(json, status) {
  const code = json && typeof json.code === 'string' ? json.code : ''
  const msg = json && typeof json.message === 'string' ? json.message.slice(0, 300) : ''
  const err = new Error(msg || code || ('HTTP ' + status))
  err.name = 'ApiError'
  err.code = code
  err.serverMessage = msg
  return err
}

export function friendlyError(t, err, fallbackKey) {
  if (err && err.code && ERROR_TEXT_KEYS[err.code]) return t(ERROR_TEXT_KEYS[err.code])
  return remoteErrorText(t, err, fallbackKey)
}

export function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-dsh-employee-center': '1' },
    body: JSON.stringify(body),
  }).then(function (res) {
    return res.json().catch(function () { return null }).then(function (json) {
      if (!res.ok || !json || json.ok === false) throw makeApiError(json, res.status)
      return json
    })
  })
}

export function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(text)
  }
  return Promise.reject(new Error('clipboard unavailable'))
}
