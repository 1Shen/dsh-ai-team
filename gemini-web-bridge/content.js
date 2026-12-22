const SELECTORS = {
  editor: ['div.ql-editor[contenteditable="true"]', 'rich-textarea [contenteditable="true"]', 'textarea'],
  answer: ['deep-research-report .markdown, research-report .markdown', 'canvas-panel .markdown, canvas-panel .ql-editor', 'model-response', '.model-response-text'],
  generating: 'button[aria-label="Stop response"], button[aria-label="停止回答"], model-response[aria-busy=true]',
}

function markdown(node) {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1 || node.matches('script,style,svg,button,[hidden],[aria-hidden=true]')) return ''
  const tag = node.localName
  if (tag === 'pre') return '\n\n~~~\n' + node.innerText + '\n~~~\n\n'
  if (tag === 'table') {
    const rows = Array.from(node.rows, row => '| ' + Array.from(row.cells, cell =>
      cell.innerText.replace(/\|/g, '\\|').replace(/\n/g, '<br>')).join(' | ') + ' |')
    if (rows.length) rows.splice(1, 0, '|' + ' --- |'.repeat(node.rows[0].cells.length))
    return '\n\n' + rows.join('\n') + '\n\n'
  }
  const text = Array.from(node.childNodes, markdown).join('')
  if (/^h[1-6]$/.test(tag)) return '\n\n' + '#'.repeat(Number(tag[1])) + ' ' + text + '\n\n'
  if (tag === 'a' && /^https?:/.test(node.href)) return '[' + text + '](' + node.href + ')'
  if (tag === 'code') return '\x60' + text + '\x60'
  if (tag === 'li') return '\n' + (node.parentElement.localName === 'ol' ? '1. ' : '- ') + text.trim()
  if (tag === 'br') return '\n'
  return ['p', 'ol', 'ul', 'div'].includes(tag) ? text + '\n\n' : text
}

const host = document.createElement('div')
host.id = 'dsh-gemini-web'
const root = host.attachShadow({ mode: 'closed' })
root.innerHTML = '<style>details{font:13px system-ui;background:#203049;color:white;padding:12px;border-radius:16px;max-width:270px;box-shadow:0 4px 22px #0003}summary,button{cursor:pointer}button,select{padding:6px;border-radius:8px;border:none;margin:6px 3px 0 0;max-width:100%}output{display:block;overflow-wrap:anywhere;margin-top:6px}</style>' +
  '<details><summary>DSH 桥接</summary><select aria-label="目标房间"></select><button id="refresh">刷新</button><br><button id="answer">回传最新回答</button><button id="paste">从剪贴板回传</button><button id="copy" hidden>复制原提示词</button><button id="current">复制当前输入</button><div id="preview" hidden><p id="target"></p><textarea aria-label="待回传正文" rows="8" style="width:100%;box-sizing:border-box"></textarea><button id="confirm">确认回传</button><button id="cancel">取消</button></div><output></output></details>'
document.body.append(host)
const $ = selector => root.querySelector(selector)
const panel = $('details')
const select = $('select')
function tell(message) { $('output').textContent = message; panel.open = true }
async function call(route, body) {
  const result = await chrome.runtime.sendMessage({ route, body })
  if (!result.ok) throw Error(result.error)
  return result
}
async function refresh() {
  if (!$('#preview').hidden) return
  select.replaceChildren()
  try {
    const data = await call('rooms')
    for (const room of data.rooms) select.add(new Option(room.name, room.id))
    select.value = data.activeRoomId || ''
  } catch (err) { tell(err.message) }
}
panel.ontoggle = () => { if (panel.open) refresh(); else clearPreview() }
$('#refresh').onclick = refresh
function locate(selectors) {
  for (const selector of selectors) {
    const last = Array.from(document.querySelectorAll(selector)).filter(el => el.getClientRects().length).at(-1)
    if (last) return last
  }
}
let pending = false
async function fill() {
  if (pending || document.hidden || !document.hasFocus() || !$('#copy').hidden) return
  pending = true
  try {
    const { item } = await call('pending-prompt')
    if (!item) return
    const editor = locate(SELECTORS.editor)
    if (!editor || (editor.value || editor.innerText || '').trim()) {
      $('#copy').hidden = false
      $('#copy').onclick = async event => {
        if (!event.isTrusted) return
        try { await navigator.clipboard.writeText(item.prompt) } catch { return tell('复制失败，请检查剪贴板权限') }
        $('#copy').hidden = true
        $('#copy').onclick = null
        tell('已复制，请手动粘贴')
      }
      tell('未找到空输入框，请复制原提示词手动粘贴')
      return
    }
    editor.focus()
    if (editor.localName === 'textarea') editor.value = item.prompt
    else editor.innerText = item.prompt
    editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: item.prompt }))
    tell('已填入来自房间《' + item.roomName + '》的调研提示词，请确认模式后手动发送')
  } catch { /* Unpaired users can test the connection in the popup. */ }
  finally { pending = false }
}
window.addEventListener('focus', fill)
document.addEventListener('visibilitychange', fill)
fill()

$('#current').onclick = async event => {
  if (!event.isTrusted) return
  const editor = locate(SELECTORS.editor)
  const text = editor?.value ?? editor?.innerText
  if (!text?.trim()) return tell('未找到输入内容，请手动选中复制')
  try { await navigator.clipboard.writeText(text); tell('已复制当前输入') }
  catch { tell('复制失败，请检查剪贴板权限') }
}

let preview = null
function clearPreview() {
  preview = null
  $('#preview').hidden = true
  $('textarea').value = ''
  select.disabled = $('#refresh').disabled = $('#answer').disabled = $('#paste').disabled = false
}
$('#cancel').onclick = () => { clearPreview(); tell('已取消') }

async function send(event) {
  if (!event.isTrusted) return
  if (!select.value) return tell('请先选择目标房间')
  const action = event.currentTarget.id
  const roomId = select.value
  const sourceUrl = location.origin + location.pathname
  const roomName = select.selectedOptions[0]?.textContent
  select.disabled = $('#refresh').disabled = $('#answer').disabled = $('#paste').disabled = true
  $('#confirm').disabled = $('#cancel').disabled = true
  try {
    let text
    if (action === 'paste') {
      try { text = await navigator.clipboard.readText() }
      catch { return tell('读取失败，请检查剪贴板权限') }
      if (!text.trim()) return tell('剪贴板没有文本')
      if (!panel.open) return
      preview = { roomId, sourceUrl }
      $('#target').textContent = '目标房间：' + roomName
      $('textarea').value = text
      $('#preview').hidden = false
      return tell('请核对正文，确认后写入报告')
    } else if (action === 'confirm') {
      if (!preview || preview.roomId !== roomId || preview.sourceUrl !== sourceUrl) {
        clearPreview()
        return tell('房间或页面已切换，请重新读取')
      }
      text = $('textarea').value
    } else {
      if (document.querySelector(SELECTORS.generating)) return tell('请等待生成完成')
      const answer = locate(SELECTORS.answer)
      if (answer) text = markdown(answer).trim()
    }
    if (!text?.trim()) return tell('未找到内容，请复制回答后从剪贴板回传')
    const data = await call('import', { roomId, markdown: text, sourceUrl })
    clearPreview()
    tell('已存入 ' + data.reportRelPath)
  } catch (err) { tell(err.message) }
  finally {
    $('#confirm').disabled = $('#cancel').disabled = false
    if (!preview) clearPreview()
  }
}
$('#confirm').onclick = $('#answer').onclick = $('#paste').onclick = send
