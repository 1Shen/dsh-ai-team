const address = document.querySelector('#address')
const secret = document.querySelector('#secret')
const out = document.querySelector('output')
chrome.storage.local.get('address').then(data => { if (data.address) address.value = data.address })
document.querySelector('button').onclick = async () => {
  const url = address.value.trim().replace(/\/$/, '')
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(url) || !(Number(url.split(':')[2]) <= 65535))
    return out.textContent = '仅支持本机 127.0.0.1 地址和端口'
  await chrome.storage.local.set({ address: url, ...(secret.value.trim() ? { token: secret.value.trim() } : {}) })
  secret.value = ''
  const result = await chrome.runtime.sendMessage({ route: 'health' })
  out.textContent = result.ok ? '连接成功 · ' + result.pluginVersion : result.error
}
