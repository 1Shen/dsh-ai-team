chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })

async function request({ route, body }) {
  const { address, token } = await chrome.storage.local.get(['address', 'token'])
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(address) || !token) throw Error('请先配对')
  const response = await fetch(address + '/bridge/' + route, {
    method: route === 'import' ? 'POST' : 'GET',
    headers: { 'X-DSH-Bridge-Token': token, 'Content-Type': 'application/json' },
    redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(15000),
    body: route === 'import' ? JSON.stringify(body) : undefined,
  })
  const result = await response.json()
  if (!response.ok) throw Error(result.code || '请求失败 ' + response.status)
  return result
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !['health', 'pending-prompt', 'rooms', 'import'].includes(msg.route)) return
  request(msg).then(reply, err => reply({ ok: false, error: err.message }))
  return true
})
