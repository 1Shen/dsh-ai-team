import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
const useRef = React.useRef
import { STARTERS } from './i18n.js'
import { asDate, dayKeyOf, dayLabelOf, fmtClock, fmtNumber, fmtSecs, modelDisplay, parseGroupSyncPrompt, totalTokensOf } from './api.js'
import { Avatar, MessageAttachments, CollapsibleText, Spinner, ToolGroup, visibleDmText } from './primitives.js'

export function privateTurns(turns) {
  return (Array.isArray(turns) ? turns : []).filter(turn =>
    turn && turn.source !== 'group' && turn.meta?.source !== 'group' && !parseGroupSyncPrompt(turn.user_text))
}

// Shared private-turn bubble: user row + assistant avatar/body used by the
// Gemini, ChatGPT and intranet streams. Member-specific blocks (tools,
// approval cards, retry actions) stay in each member's turn wrapper.
export function SharedTurnBubble(props) {
  const assistantProps = { key: 'assistant', className: props.assistantClassName || 'ec-assistant' }
  if (props.turnStatus) assistantProps['data-turn-status'] = props.turnStatus
  const avatarTag = props.avatarTag || 'div'
  return h(React.Fragment, null,
    h('div', { key: 'user', className: props.userRowClassName || 'ec-user-row' },
      h('div', { className: props.userBubbleClassName || 'ec-user-bubble' }, props.userContent, h(MessageAttachments, props))),
    h('div', assistantProps,
      h(avatarTag, { className: 'ec-assistant-av' }, h(Avatar, { kind: props.avatarKind, size: 28, alt: props.avatarAlt })),
      h('div', { className: props.assistantBodyClassName || 'ec-assistant-body' }, props.children)))
}

// Shared private-stream scroll shell: 48px near-bottom follow + jump button
// (Gemini / intranet) or eager live-edge pinning (ChatGPT). Called as a plain
// helper so the hooks run inside the caller component and the DOM stays flat.
export function SharedTurnStream(props) {
  const t = props.t
  const scrollRef = useRef(null)
  const nearRef = useRef(true)
  const jumpPair = useState(false)
  const showJump = jumpPair[0]
  const setShowJump = jumpPair[1]
  const followAlways = props.mode === 'always'
  const scrollToBottom = function (smooth) {
    const el = scrollRef.current
    if (!el) return
    if (smooth) {
      try { el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) } catch (e) { el.scrollTop = el.scrollHeight }
      return
    }
    try {
      const top = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
      if (typeof el.scrollTo === 'function') el.scrollTo({ top: top, behavior: 'auto' })
      else el.scrollTop = top
    } catch (e) {
      try { el.scrollTop = el.scrollHeight } catch (e2) { /* ignore */ }
    }
  }
  const jumpBottom = function () {
    nearRef.current = true
    setShowJump(false)
    scrollToBottom(props.jumpBehavior === 'smooth')
  }
  const onScroll = function (e) {
    if (followAlways) return
    const el = (e && e.currentTarget) || scrollRef.current
    if (!el) return
    const height = typeof el.scrollHeight === 'number' ? el.scrollHeight : 0
    const top = typeof el.scrollTop === 'number' ? el.scrollTop : 0
    const client = typeof el.clientHeight === 'number' ? el.clientHeight : 0
    const dist = height - top - client
    const near = dist < 48
    nearRef.current = near
    setShowJump(!near)
  }
  useEffect(function () {
    if (!props.resetDeps) return
    nearRef.current = true
    setShowJump(false)
    scrollToBottom(false)
  }, props.resetDeps || [])
  useEffect(function () {
    if (followAlways) {
      const el = scrollRef.current
      if (el) { try { el.scrollTop = el.scrollHeight } catch (e) { /* ignore */ } }
      return
    }
    if (!nearRef.current) return
    scrollToBottom(false)
  }, props.followDeps || [])
  const streamProps = { className: props.streamClassName, ref: scrollRef }
  if (!followAlways) streamProps.onScroll = onScroll
  if (props.streamRole) streamProps.role = props.streamRole
  if (props.streamAriaLabel) streamProps['aria-label'] = props.streamAriaLabel
  if (props.elementKey) streamProps.key = props.elementKey
  return h('div', { className: props.wrapClassName || 'ec-stream-wrap' },
    h('div', streamProps, h('div', { className: props.innerClassName || 'ec-stream-inner' }, props.children)),
    showJump ? h('button', { key: 'jump', type: 'button', className: 'ec-jump', onClick: jumpBottom }, '↓ ' + t('backToLatest')) : null)
}

export function GeminiTurnBlock(props) {
  const t = props.t
  const turn = props.turn || {}
  const now = props.now

  const rawUserText = visibleDmText(String(turn.user_text || ''))
  const retryUserText = rawUserText
  const timeline = Array.isArray(turn.timeline) ? turn.timeline : []
  const tools = []
  const errors = []
  const assistantTexts = []
  let textTruncated = false
  for (let i = 0; i < timeline.length; i++) {
    const item = timeline[i]
    if (!item) continue
    if (item.kind === 'tool') tools.push(item)
    else if (item.kind === 'error' && item.text) errors.push(item)
    else if (item.kind === 'assistant' && typeof item.text === 'string' && item.text.trim()) {
      assistantTexts.push(item.text)
      if (item.text_truncated) textTruncated = true
    }
  }
  const text = assistantTexts.join('\n\n')
  const finalText = (typeof turn.response === 'string' && turn.response.trim()) ? turn.response : text
  const displayText = finalText
  const status = turn.status || ''
  const running = status === 'running'
  const failed = status === 'failed'
  const cancelled = status === 'cancelled'
  const hasRunningTool = tools.some(function (x) { return x && x.state === 'running' })
  const body = []
  if (tools.length) body.push(h(ToolGroup, { key: 'tools', tools: tools, turn: turn, now: now, t: t, onOpenJob: props.onOpenJob }))
  if (typeof turn.thinkingText === 'string' && turn.thinkingText.trim()) {
    body.push(h('details', { key: 'thinking-text', className: 'ec-thinking-fold' },
      h('summary', { className: 'ec-sync-fold-btn' }, t('groupProcessThinking')),
      h('pre', { className: 'ec-sync-fold-body' }, turn.thinkingText.trim())))
  }
  errors.forEach(function (it, i) {
    body.push(h('div', { key: 'tlerr-' + i, className: 'ec-error-item', role: 'alert' }, String(it.text || '')))
  })
  if (displayText) body.push(h('div', { key: 'text', className: 'ec-reply-text' }, displayText))
  if (text && textTruncated) body.push(h('div', { key: 'trunc', className: 'ec-note' }, t('truncated')))
  if (running && !displayText && !hasRunningTool) {
    body.push(h('div', { key: 'thinking', className: 'ec-thinking' }, h(Spinner), h('span', null, t('thinking'))))
  }
  if (!running && !failed && !cancelled && !displayText && !tools.length && !errors.length) {
    body.push(h('div', { key: 'empty', className: 'ec-note' }, t('emptyReply')))
  }
  if (failed || cancelled) {
    const msg = turn.error ? String(turn.error) : (failed ? t('turnErrorFallback') : t('cancelledNote'))
    body.push(h('div', { key: 'turnerr', className: 'ec-error-item', role: 'alert' },
      h('div', null, msg),
      turn.user_text
        ? h('button', { type: 'button', className: 'ec-link', onClick: function () { if (props.onRetryTurn) props.onRetryTurn(retryUserText) } }, t('retrySend'))
        : null))
  }
  const foot = []
  if (turn.finished_at) foot.push(fmtClock(turn.finished_at))
  else if (turn.started_at) foot.push(fmtClock(turn.started_at))
  let durSec = null
  if (Number.isFinite(turn.duration_seconds) && turn.duration_seconds >= 0) durSec = turn.duration_seconds
  else {
    const a = asDate(turn.started_at)
    const b = turn.finished_at ? asDate(turn.finished_at) : (running ? new Date(now) : null)
    if (a && b) durSec = Math.max(0, (b.getTime() - a.getTime()) / 1000)
  }
  if (durSec !== null) foot.push(t('duration') + ' ' + fmtSecs(durSec))
  const toks = totalTokensOf(turn.usage)
  if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
  if (turn.model) foot.push(modelDisplay(turn.model))
  if (foot.length) body.push(h('div', { key: 'foot', className: 'ec-foot' }, foot.join(' · ')))
  if (!running && finalText && typeof props.onHandoffToDeepSeek === 'function') {
    body.push(h('div', { key: 'handoff', className: 'ec-handoff-row' },
      h('button', {
        type: 'button', className: 'ec-handoff-btn',
        title: t('handoffToDeepSeek'),
        onClick: function () { props.onHandoffToDeepSeek(finalText) },
      }, t('handoffToDeepSeek'))))
  }
  const userBubble = rawUserText
  return SharedTurnBubble({
    attachments: turn.attachments,
    userContent: [turn.source === 'command' ? h('span', { className: 'ec-source-tag' }, t('sourceCommand')) : null, userBubble],
    avatarKind: 'gemini',
    avatarAlt: 'Gemini',
    children: body,
  })
}

export function GeminiEmpty(props) {
  const t = props.t
  return h('div', { className: 'ec-empty' },
    h(Avatar, { kind: 'gemini', size: 64, alt: 'Gemini' }),
    h('div', { className: 'ec-empty-title' }, t('emptyTitle')),
    h('div', { className: 'ec-empty-hint' }, t('emptyHint')),
    h('div', { className: 'ec-starters' }, STARTERS.map(function (key) {
      return h('button', {
        key: key, type: 'button', className: 'ec-starter',
        onClick: function () { if (props.onPickStarter) props.onPickStarter(t(key)) },
      }, t(key))
    })))
}

export function StreamSkeleton(props) {
  const t = props.t
  return h('div', { className: 'ec-skeleton', role: 'status' },
    h('div', { className: 'ec-skel ec-skel--title' }),
    h('div', { className: 'ec-skel ec-skel--bubble' }),
    h('div', { className: 'ec-skel ec-skel--line' }),
    h('div', { className: 'ec-skel ec-skel--line2' }),
    h('div', { className: 'ec-skel ec-skel--line3' }),
    h('div', { className: 'ec-note' }, t('loadingThread')))
}

function cleanGroupTurnPrompt(raw) {
  let s = visibleDmText(String(raw || ''))
  const parsed = parseGroupSyncPrompt(s)
  if (parsed && typeof parsed.body === 'string' && parsed.body.trim()) s = parsed.body
  s = s.replace(/^\[群聊设定[^\]]*\][\s\S]*?(?:\n\n|$)/, '').replace(/^\[人设\][\s\S]*?(?:\n\n|$)/, '').trim()
  return s || '（群聊消息）'
}

export function GroupProcessPanel(props) {
  const t = props.t
  const list = Array.isArray(props.turns) ? props.turns.filter(Boolean) : []
  const hasRunning = list.some(function (x) { return x && x.status === 'running' })
  const openPair = useState(function () { return hasRunning || props.defaultOpen === true })
  const open = openPair[0]
  const setOpen = openPair[1]
  useEffect(function () {
    if (hasRunning || props.defaultOpen === true) setOpen(true)
  }, [hasRunning, props.defaultOpen])
  if (!list.length) return null
  const recent = list.slice(-10)
  const avatarKind = props.kind === 'codex' ? 'codex' : 'gemini'
  const avatarAlt = avatarKind === 'codex' ? 'ChatGPT' : 'Gemini'
  const revealCtx = props.sessionId ? { anchorId: props.sessionId } : null
  return h('div', { className: 'ec-group-process-panel' + (hasRunning ? ' ec-group-process-panel--running' : ''), 'data-group-process': avatarKind },
    h('button', {
      type: 'button',
      className: 'ec-group-process-toggle',
      'aria-expanded': open ? 'true' : 'false',
      onClick: function () { setOpen(function (v) { return !v }) },
    },
      hasRunning ? h(Spinner, { small: true }) : null,
      h('span', null, hasRunning ? t('groupProcessRunning') : t('groupProcessToggle', { n: list.length })),
      h('span', { className: 'ec-group-process-caret', 'aria-hidden': true }, open ? '▾' : '▸')),
    open ? h('div', { className: 'ec-group-process-list' }, recent.map(function (turn, idx) {
      const status = typeof turn.status === 'string' ? turn.status : 'running'
      const running = status === 'running'
      const tools = Array.isArray(turn.timeline) ? turn.timeline.filter(function (x) { return x && x.kind === 'tool' }) : []
      const text = (typeof turn.response === 'string' && turn.response) || (typeof turn.reply_text === 'string' && turn.reply_text) || ''
      const thinking = typeof turn.thinkingText === 'string' ? turn.thinkingText.trim() : ''
      const started = turn.started_at || turn.created_at
      const a = asDate(started)
      const b = turn.finished_at ? asDate(turn.finished_at) : (running ? new Date(typeof props.now === 'number' ? props.now : Date.now()) : null)
      const durSec = a && b ? Math.max(0, (b.getTime() - a.getTime()) / 1000) : null
      const foot = []
      if (started) { const clk = fmtClock(started); if (clk) foot.push(clk) }
      if (durSec !== null) foot.push(t('duration') + ' ' + fmtSecs(durSec))
      const toks = totalTokensOf(turn.usage)
      if (toks !== null) foot.push(t('tokens', { n: fmtNumber(toks) }))
      if (turn.model) foot.push(String(turn.model))
      if (turn.sandbox) foot.push(String(turn.sandbox))
      const body = []
      if (tools.length) body.push(h(ToolGroup, { key: 'tools', tools: tools, turn: { status: status, started_at: started, finished_at: turn.finished_at }, now: props.now, t: t }))
      if (thinking) {
        body.push(h('details', { key: 'think', className: 'ec-thinking-fold', open: running && !text ? true : undefined },
          h('summary', { className: 'ec-sync-fold-btn' }, t('groupProcessThinking')),
          h('pre', { className: 'ec-sync-fold-body' }, thinking)))
      }
      if (text) {
        body.push(h('div', { key: 'text', className: 'ec-reply-text' },
          h(CollapsibleText, { t: t, text: text, revealContext: revealCtx })))
      } else if (running && !tools.length && !thinking) {
        body.push(h('div', { key: 'wait', className: 'ec-thinking' }, h(Spinner), h('span', null, avatarKind === 'codex' ? t('codexThinking') : t('thinking'))))
      }
      if (turn.error) body.push(h('div', { key: 'err', className: 'ec-error-item', role: 'alert' }, String(turn.error)))
      if (foot.length) body.push(h('div', { key: 'foot', className: 'ec-foot' }, foot.join(' · ')))
      return h('div', { key: turn.turn_id || turn.id || ('gp-' + idx), className: 'ec-group-process-card', 'data-turn-status': status },
        SharedTurnBubble({
          attachments: turn.attachments,
          userContent: [h('span', { key: 'tag', className: 'ec-source-tag' }, '群聊'), cleanGroupTurnPrompt(turn.user_text)],
          avatarKind: avatarKind,
          avatarAlt: avatarAlt,
          turnStatus: status,
          children: body,
        }))
    })) : null)
}

export function MessageStream(props) {
  const t = props.t
  const data = props.data
  const turns = privateTurns(props.turns)
  const groupTurns = data && Array.isArray(data.group_turns) ? data.group_turns : []
  const sessionId = props.sessionId
  const awaitingHere = !!props.awaitingHere

  const inner = []
  if (data && props.error) {
    inner.push(h('div', { key: 'refresh-err', className: 'ec-errorbar', role: 'alert' },
      h('span', null, t('refreshFailed')),
      h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry'))))
  }
  if (!data && props.loading) inner.push(h(StreamSkeleton, { key: 'sk', t: t }))
  if (!data && !props.loading && props.error) {
    inner.push(h('div', { key: 'load-err', className: 'ec-empty', role: 'alert' },
      h('div', { className: 'ec-empty-title' }, t('loadFailed', { msg: props.error })),
      h('button', { type: 'button', className: 'ec-btn', onClick: props.onReload }, t('retry'))))
  }
  if (data) {
    if (turns.length) {
      let prevDay = null
      turns.forEach(function (turn, idx) {
        const dk = dayKeyOf(turn && turn.started_at)
        const label = dayLabelOf(turn && turn.started_at, t)
        if (label && dk !== prevDay) {
          inner.push(h('div', { key: 'day-' + idx, className: 'ec-day' }, label))
          prevDay = dk
        }
        inner.push(h(GeminiTurnBlock, {
          key: (turn && turn.turn_id) || ('turn-' + idx),
          t: t, turn: turn, now: props.now, onRetryTurn: props.onRetryTurn, onOpenJob: props.onOpenJob,
          onHandoffToDeepSeek: props.onHandoffToDeepSeek,
        }))
      })
    } else if (!awaitingHere && !groupTurns.length) {
      inner.push(h(GeminiEmpty, { key: 'empty', t: t, onPickStarter: props.onPickStarter }))
    }
    if (groupTurns.length) {
      inner.push(h(GroupProcessPanel, { key: 'group-process', kind: 'gemini', t: t, turns: groupTurns, now: props.now, sessionId: sessionId, defaultOpen: turns.length === 0 }))
    }
    if (awaitingHere) {
      inner.push(h('div', { key: 'awaiting', className: 'ec-awaiting' }, h(Spinner), h('span', null, t('awaiting'))))
    }
  }
  return SharedTurnStream({
    t: t,
    mode: 'near',
    wrapClassName: 'ec-stream-wrap',
    streamClassName: 'ec-stream',
    innerClassName: 'ec-stream-inner',
    streamRole: 'log',
    streamAriaLabel: t('rightTitle'),
    resetDeps: [sessionId, props.scrollReset],
    followDeps: [turns, groupTurns.length, awaitingHere, props.loading, props.error, sessionId, props.now],
    jumpBehavior: 'smooth',
    children: inner,
  })
}

// ---- v9 voice input for custom (Gemini / group) composers -------------------
// Uses the enabled DSH speech Remote (`remote.speech.transcribe`) with a
// bounded 16 kHz mono PCM16 WAV captured in this browser. Transcribing only
// inserts text into the local draft; it never submits automatically.
