// Render the built client with the same hook and network harness as client-smoke.
export async function markdownSmoke({ T, t, h, capture, textOf, findOne, mountManual, navigatorStub, check2, group, vmJsonResponse }) {
  const check = (name, ok) => check2('Markdown ' + name, ok)
  const render = (text, props) => capture(h(T.MarkdownContent, { t, text, ...props }))
  const tag = (cap, name) => cap.hosts.filter(el => el.type === name)
  const cls = (cap, name) => cap.hosts.filter(el => el.props.className?.split(' ').includes(name))
  const md = render([
    '# 信号 #', '## 进度', '### 计划', '---',
    '> **引用**', '> 第二行', '', '3. 跟进', '   - [x] 处理', '   - [ ] 待办', '4. 汇报',
    '', '+ 一', '    * 子项', '      续行', '+ 二',
  ].join('\r\n'))
  check('headings and divider', textOf(tag(md, 'h1')[0]) === '信号' && ['h2', 'h3', 'hr'].every(name => tag(md, name).length === 1))
  check('multiline quote', textOf(tag(md, 'blockquote')[0]).includes('第二行') && tag(md, 'br').length === 2)
  check('nested lists, ordered start and continuations', tag(md, 'ol')[0]?.props.start === 3 && tag(md, 'ul').length === 3 && md.text.includes('子项 续行'))
  const list = T.parseMarkdownBlocks('- a\ncontinued\n- b\n\nparagraph')
  check('unindented continuation stops at a blank line', list[0].items[0].text === 'a\ncontinued' && list[0].items.length === 2 && list[1].text === 'paragraph')
  const tasks = tag(md, 'input')
  check('read-only task states', tasks.length === 2 && tasks.every((el, i) => el.props.type === 'checkbox'
    && el.props.checked === (i === 0) && el.props.disabled && el.props.readOnly))
  const table = render('| **项目** | 结果 | 备注 |\n|:---|:---:|---:|\n| a\\|b | `x|y` | [文件](file:///C:/a.md) | extra |\n| 末尾 |', { revealContext: { groupId: group.id } })
  check('table structure, padding and trimming', ['table', 'thead', 'tbody', 'strong'].every(name => tag(table, name).length === 1)
    && tag(table, 'td').length === 6 && textOf(tag(table, 'td')[5]) === '' && !table.text.includes('extra'))
  check('table alignment and inline cells', tag(table, 'th').map(el => el.props.style.textAlign).join() === 'left,center,right'
    && table.text.includes('a|b') && textOf(tag(table, 'code')[0]) === 'x|y' && cls(table, 'ec-file-link').length === 1)
  check('escaped pipe in table code', textOf(tag(render('| x |\n|---|\n| `a\\|b` |'), 'code')[0]) === 'a|b')
  const styled = render('**粗** *斜* ~~删~~ ***强调*** __粗__ _斜_ `inline_code` ``a`b``')
  check('inline marks and double backticks', tag(styled, 'strong').length === 3 && tag(styled, 'em').length === 3
    && textOf(tag(styled, 'del')[0]) === '删' && tag(styled, 'code').map(textOf).join() === 'inline_code,a`b')
  const plain = render('anchor_session_id dsh_session_id foo__bar__baz \\*原样\\* **未闭合\n下一行**')
  check('identifiers, escapes, incomplete and multiline emphasis', plain.text === 'anchor_session_id dsh_session_id foo__bar__baz *原样* **未闭合 下一行**'
    && !tag(plain, 'em').length && !tag(plain, 'strong').length)
  const raw = '<script>alert(1)</script><img onerror=alert(1)>'
  const unsafe = render(raw + ' [click](javascript:alert(1)) [x](data:text/html,1) [x](vbscript:a) [x](//bad) [x](file:///C:/a)')
  check('HTML and unsupported protocols stay inert', unsafe.text.includes(raw) && unsafe.text.includes('[click](javascript:alert(1))')
    && !unsafe.hosts.some(el => ['script', 'img', 'a', 'button'].includes(el.type)))
  const links = tag(render('[站点](https://example.com/a_(b)) 和 http://example.org/x。下一句'), 'a')
  check('balanced link targets and bare URLs with punctuation', links.length === 2 && links[0].props.href === 'https://example.com/a_(b)'
    && links[1].props.href === 'http://example.org/x' && links.every(el => el.props.target === '_blank' && el.props.rel === 'noopener noreferrer'))
  const code = '  @Gemini **原样**\n`gateway/server.mjs`'
  const source = '  ````js\n' + code + '\n```\n````'
  const fenced = render(source, { mentionMembers: group.members, revealContext: { groupId: group.id } })
  check('fence length and inert contents', textOf(tag(fenced, 'pre')[0]) === code + '\n```' && !tag(fenced, 'strong').length
    && !cls(fenced, 'ec-group-mention').length && !cls(fenced, 'ec-file-link').length && textOf(cls(fenced, 'ec-md-code-lang')[0]) === 'js')
  const unclosed = render('~~~sh\n' + code)
  check('incomplete stream preserves code', textOf(tag(unclosed, 'pre')[0]) === code)
  const fold = mountManual(T.MarkdownContent, { t, text: source, collapsible: true, maxLines: 2 })
  const preview = () => capture(fold.output)
  const toggle = () => { cls(preview(), 'ec-remote-fold')[0].props.onClick(); fold.flush() }
  check('incomplete folded fence', textOf(tag(preview(), 'pre')[0]).includes('@Gemini') && !preview().text.includes('gateway'))
  check('fold indicator stays outside the code', textOf(tag(preview(), 'pre')[0]) === '  @Gemini **原样**' && preview().text.includes('…'))
  toggle()
  check('expand restores code', textOf(tag(preview(), 'pre')[0]) === code + '\n```')
  const block = findOne(fold.output, el => el.props.block?.type === 'code')
  const codeHost = mountManual(block.type, block.props)
  const savedClipboard = navigatorStub.clipboard
  let copied
  try {
    navigatorStub.clipboard = { writeText: async value => { copied = value } }
    await cls(capture(codeHost.output), 'ec-md-code-copy')[0].props.onClick()
    codeHost.flush()
    check('copy preserves whitespace and shows feedback', copied === code + '\n```' && textOf(codeHost.output).includes(t('copied')))
  } finally { navigatorStub.clipboard = savedClipboard; codeHost.unmount() }
  toggle()
  check('collapse hides tail', !preview().text.includes('gateway'))
  fold.unmount()

  const user = '# 用户 **原样**'
  const path = 'file:///C:/repo/server.mjs#L10'
  const reply = '# 回复 **内容**\n@Gemini [server.mjs](' + path + ') `gateway/server.mjs`'
  const groupItem = msg => capture(h(T.GroupMessageItem, { t, group, msg, anchorId: 'group-anchor' }))
  const userCap = groupItem({ role: 'user', text: user })
  check('group user is plain', userCap.text.includes(user) && !tag(userCap, 'h1').length && !tag(userCap, 'strong').length)
  const groupCap = groupItem({ role: 'member', memberId: 'codex', text: reply })
  const files = cls(groupCap, 'ec-file-link')
  check('group AI renders markdown, mention and both file styles', tag(groupCap, 'h1').length === 1 && cls(groupCap, 'ec-group-mention').length === 1
    && files.length === 2 && files[0].props.title.includes('C:/repo/server.mjs') && !files[0].props.title.includes('#L10'))
  const oldFetch = globalThis.fetch
  const calls = []
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, ...JSON.parse(init.body) })
      return vmJsonResponse(200, { ok: true })
    }
    for (const file of files) await file.props.onClick()
    check('group reveal sends raw paths and scope', calls.length === 2 && calls[0].path === path && calls[1].path === 'gateway/server.mjs'
      && calls.every(call => call.url === '/agy-panel/api/fs/reveal' && call.group_id === group.id && call.anchor_session_id === 'group-anchor'))
    for (const [name, Component] of [['Gemini', T.MessageStream], ['Codex', T.CodexStream]]) {
      const turn = { status: 'completed', user_text: user, reply_text: reply, thinkingText: '**思考**' }
      const stream = capture(h(Component, { t, data: {}, sessionId: name, turns: [turn] }))
      check(name + ' formats only reply', stream.text.includes(user) && stream.text.includes('**思考**') && tag(stream, 'h1').length === 1
        && textOf(tag(stream, 'h1')[0]).includes('内容') && cls(stream, 'ec-file-link').length === 2)
      await cls(stream, 'ec-file-link')[0]?.props.onClick()
      check(name + ' reveal uses session', calls.at(-1)?.anchor_session_id === name && !calls.at(-1).group_id)
    }
  } finally { globalThis.fetch = oldFetch }
  for (const msg of [{ role: 'system' }, { role: 'member', memberId: 'gemini', meta: { kind: 'quota_notice' } }]) {
    const notice = groupItem({ ...msg, text: user })
    check((msg.meta?.kind || msg.role) + ' stays plain', notice.text.includes(user) && !tag(notice, 'h1').length)
  }
  const remote = capture(h(T.RemoteTask, { t, task: { state: 'completed', user_text: user, result: reply } }))
  check('remote formats only AI result without local reveal', remote.text.includes(user) && tag(remote, 'h1').length === 1
    && !cls(remote, 'ec-file-link').length && remote.text.includes('gateway/server.mjs'))
  const failed = mountManual(T.MarkdownContent, { t, text: reply, onRevealPath: async () => { throw { code: 'PATH_OUT_OF_SCOPE' } } })
  await cls(capture(failed.output), 'ec-file-link')[0].props.onClick()
  failed.flush()
  check('reveal failure remains inline', textOf(cls(capture(failed.output), 'ec-group-reveal-error')[0]) === t('groupRevealOutOfScope'))
  failed.unmount()
  const large = '|a'.repeat(500) + '|\n' + '|---'.repeat(500) + '|\n' + '|b|\n'.repeat(100)
  check('excessive table padding falls back losslessly', T.parseMarkdownBlocks(large)[0].text === large)
  check('huge replies and deep nesting remain bounded', T.parseMarkdownBlocks('a'.repeat(100001))[0].type === 'literal'
    && tag(render('>'.repeat(5000) + 'end'), 'blockquote').length === 4)
}
