// Exercise the bundled workspace with the shared smoke renderer.
export async function liveTurnSmoke({ T, h, t, capture, textOf, findOne, mountManual, check2, group, gWorkspaceProps }) {
  const check = (name, ok) => check2('live turn ' + name, ok)
  const withClass = name => el => el.props.className?.split(' ').includes(name)
  const live = {
    thinkingText: 'start\nfirst\nsecond\nthird\nlatest',
    timeline: [{ kind: 'tool', callId: 'r', name: 'inspect', state: 'running' }],
    progressText: 'phase 1',
  }
  const member = { memberId: 'gemini', channel: 'agy', status: 'running', live }
  const run = { id: 'run-live', status: 'running', members: [member] }
  const jumps = [], calls = []
  const props = { t, member, run, onOpenMemberDm: id => jumps.push(id), onCancel: id => calls.push(id) }
  const active = capture(h(T.GroupMemberRunCard, props))
  const root = active.hosts[0]
  check('shared header and body', withClass('ec-assistant')(root) && withClass('ec-group-assistant')(root)
    && active.hosts.some(withClass('ec-group-msg-card')) && root.props['data-member-status'] === 'running'
    && active.text.includes('Gemini 思考中 私聊看过程 停止'))
  active.hosts.find(withClass('ec-group-open-dm')).props.onClick()
  active.hosts.find(withClass('ec-group-run-cancel')).props.onClick()
  check('member DM and run-specific cancellation', jumps.join() === 'gemini' && calls.join() === run.id)
  check('ToolGroup and stage progress', active.hosts.some(withClass('ec-tool-run')) && active.text.includes('inspect') && active.text.includes('phase 1'))
  const card = mountManual(T.GroupMemberRunCard, props)
  const thinking = findOne(card.output, el => el.props.text === live.thinkingText)
  const preview = mountManual(thinking.type, thinking.props)
  const toggle = () => { findOne(preview.output, withClass('ec-group-live-think-toggle')).props.onClick(); preview.flush() }
  const short = () => textOf(findOne(preview.output, withClass('ec-group-live-think-preview')))
  check('four newest lines only', short() === 'first\nsecond\nthird\nlatest')
  toggle()
  check('full text on expand', textOf(findOne(preview.output, withClass('ec-group-live-think-full'))) === live.thinkingText)
  toggle()
  check('collapse returns to tail', !short().includes('start') && short().endsWith('latest'))
  preview.update({ ...thinking.props, text: 'a'.repeat(300) + 'new' })
  check('long single line tail', short().length === 240 && short().endsWith('new'))
  preview.unmount()
  card.unmount()

  const render = (changes, onIntegrate = () => {}) => capture(h(T.GroupWorkspace,
    gWorkspaceProps({ group: { ...group, ...changes }, onIntegrate })))
  const reply = { id: 'answer', role: 'member', runId: run.id, memberId: 'gemini', text: '**answer**' }
  const done = render({ messages: [reply], activeRuns: [run], runs: [run] })
  check('message wins over stale running status and renders Markdown once', done.hosts.filter(withClass('ec-group-msg-card')).length === 1
    && done.hosts.some(el => el.type === 'strong' && textOf(el) === 'answer') && !done.hosts.some(withClass('ec-group-live-assistant'))
    && !done.text.includes('latest') && !done.text.includes('inspect') && !done.text.includes('结果见下方消息'))
  const finished = { ...run, status: 'done', members: ['gemini', 'codex'].map(memberId => ({ memberId, status: 'done', text: 'ok' })) }
  const integrated = []
  const ready = render({ runs: [finished] }, payload => integrated.push(payload))
  const button = ready.hosts.find(withClass('ec-group-integrate-btn'))
  check('single lightweight action after two successes', textOf(button) === '整合本轮观点' && !ready.hosts.some(withClass('ec-group-live-assistant')))
  button.props.onClick()
  await Promise.resolve()
  check('integration payload', integrated[0]?.group_id === group.id && integrated[0]?.run_id === run.id)
  const manual = { ...finished, synthesis: { executor: 'gemini', status: 'running', live } }
  const pending = render({ runs: [manual] })
  check('manual synthesis visible outside activeRuns', pending.hosts.some(withClass('ec-group-tag--integration'))
    && pending.text.includes('Gemini·整合') && pending.text.includes('latest') && !pending.hosts.some(withClass('ec-group-integrate-btn')))
  const final = render({ messages: [{ ...reply, roleName: 'Gemini·整合' }], runs: [manual] })
  check('synthesis answer replaces live card', !final.hosts.some(withClass('ec-group-live-assistant')) && !final.text.includes('inspect'))
  const terminal = render({ runs: [{ ...run, status: 'failed', members: [{ ...member, status: 'timeout', error: '超时退出' }] }] })
  check('latest failure stays visible without stale progress', terminal.text.includes('超时退出') && !terminal.text.includes('latest')
    && terminal.hosts.some(withClass('ec-group-msg-card')) && !terminal.hosts.some(withClass('ec-group-run-card')))
  const stop = Promise.withResolvers()
  const room = mountManual(T.GroupWorkspace, gWorkspaceProps({
    group: { ...group, activeRuns: [run, { ...run, id: 'second' }] },
    onCancelGroup: () => stop.promise,
  }))
  const buttons = () => capture(room.output).hosts.filter(withClass('ec-group-run-cancel'))
  buttons()[0].props.onClick()
  room.flush()
  check('stop spinner applies only to targeted run', buttons()[0].props.disabled && !buttons()[1].props.disabled)
  stop.resolve()
  await stop.promise
  room.unmount()
  const parallel = render({ activeRuns: [{ ...run, id: 'other' }], runs: [finished] })
  check('no integration action while another run is active', !parallel.hosts.some(withClass('ec-group-integrate-bar')))
}
