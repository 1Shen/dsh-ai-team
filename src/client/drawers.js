import { groupInboxSummaryOf, groupInboxTypeLabel, groupInboxWhen, groupInboxWhere } from './group-helpers.js'
import { remoteRowBusy, remoteRowSummary } from './remote-status.js'
import { baseName } from './format.js'
import { dsCodeOfStatus, pendingKindOf } from './session-status.js'
import { copyText, getJsonSameOrigin, postJsonRemote } from './api.js'
import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
import { Avatar, EcErrorBoundary, Spinner, revealErrorText, revealPath } from './primitives.js'

export function PendingInboxBar(props) {
  const t = props.t
  const items = Array.isArray(props.items) ? props.items : []
  const count = items.length
  const loaded = props.loaded === true
  const failed = !loaded && !!props.error
  let badge = null
  if (failed) badge = h('span', { className: 'ec-inbox-badge ec-inbox-badge--unknown', 'aria-hidden': true }, t('groupInboxCountUnknown'))
  else if (loaded) badge = h('span', { className: 'ec-inbox-badge' + (count > 0 ? '' : ' ec-inbox-badge--zero'), 'aria-hidden': true }, String(count))
  const note = typeof props.note === 'string' ? props.note : ''
  return h('div', { className: 'ec-inbox-bar' },
    h('span', { className: 'ec-inbox-bar-note', role: note ? 'status' : undefined, title: note || undefined }, note),
    h('button', {
      type: 'button', className: 'ec-inbox-bar-btn', 'aria-haspopup': 'dialog', 'aria-expanded': !!props.open,
      'aria-label': loaded ? t('groupInboxOpenAria', { n: count }) : t('groupInboxTitle'),
      title: t('groupInboxHint'), onClick: props.onOpen,
    }, h('span', null, t('groupInboxTitle')), badge))
}

export function PendingInboxDrawer(props) {
  const t = props.t
  const open = !!props.open
  useEffect(function () {
    if (!open || typeof document === 'undefined') return undefined
    const onKey = function (e) { if (e && e.key === 'Escape') { try { props.onClose() } catch (e2) { /* ignore */ } } }
    document.addEventListener('keydown', onKey)
    return function () { document.removeEventListener('keydown', onKey) }
  }, [open])
  if (!open) return null
  const items = Array.isArray(props.items) ? props.items : []
  const now = typeof props.now === 'number' ? props.now : Date.now()
  const loadingFirst = !props.loaded && props.loading
  const failedFirst = !props.loaded && !!props.error
  let body
  if (loadingFirst) {
    body = h('div', { className: 'ec-inbox-empty' }, h(Spinner, { small: true }), h('span', null, t('groupInboxLoading')))
  } else if (failedFirst) {
    body = h('div', { className: 'ec-inbox-empty' },
      h('span', { role: 'alert' }, t('groupInboxLoadFailed', { msg: props.error })),
      h('button', { type: 'button', className: 'ec-link', onClick: props.onRetry }, t('groupInboxRetry')))
  } else {
    body = [
      props.error ? h('div', { key: 'stale', className: 'ec-note', role: 'status' }, t('groupInboxStaleNotice') + ' ' + t('groupInboxLoadFailed', { msg: props.error })) : null,
      items.length
        ? h('div', { key: 'list', className: 'ec-inbox-list' }, items.map(function (item, idx) {
            const it = item || {}
            const where = groupInboxWhere(t, it)
            const member = typeof it.memberName === 'string' && it.memberName ? it.memberName : ''
            const when = groupInboxWhen(t, it, now)
            return h('button', {
              key: String(it.id || ('inbox-' + idx)), type: 'button', className: 'ec-inbox-item',
              title: t('groupInboxGo'), onClick: function () { if (typeof props.onJump === 'function') props.onJump(it) },
            },
              h('span', { className: 'ec-inbox-item-head' },
                h('span', { className: 'ec-inbox-item-type ec-inbox-item-type--' + String(it.type || '') }, groupInboxTypeLabel(t, it.type)),
                h('span', { className: 'ec-inbox-item-where' }, where),
                h('span', { className: 'ec-inbox-item-go', 'aria-hidden': true }, t('groupInboxGo') + ' →')),
              h('span', { className: 'ec-inbox-item-summary' }, groupInboxSummaryOf(t, it)),
              h('span', { className: 'ec-inbox-item-meta' },
                member ? h('span', null, t('groupInboxMember', { name: member })) : null,
                when ? h('span', null, when) : null,
                it.hasCode === true ? h('span', { className: 'ec-inbox-code-hint' }, t('groupInboxCodeHint')) : null))
          })) : null,
      !items.length && !props.error
        ? h('div', { key: 'empty', className: 'ec-inbox-empty' }, h('span', null, t('groupInboxEmpty')))
        : null,
    ]
  }
  const fallback = function (err) {
    return h('div', { className: 'ec-drawer-layer' },
      h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
      h('aside', { className: 'ec-drawer ec-inbox-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupInboxTitle') },
        h('div', { className: 'ec-drawer-head' },
          h('div', { className: 'ec-drawer-title' }, t('groupInboxTitle')),
          h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
        h('div', { className: 'ec-drawer-body' },
          h('div', { className: 'ec-errorbar', role: 'alert' }, h('span', null, t('groupInboxLoadFailed', { msg: String((err && err.message) || err || '') }))))))
  }
  return h(EcErrorBoundary, { resetKey: open ? 'open' : 'closed', renderFallback: fallback },
    h('div', { className: 'ec-drawer-layer' },
      h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
      h('aside', { className: 'ec-drawer ec-inbox-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('groupInboxTitleN', { n: items.length }) },
        h('div', { className: 'ec-drawer-head' },
          h('div', { className: 'ec-drawer-headcol' },
            h('div', { className: 'ec-drawer-title' }, t('groupInboxTitleN', { n: items.length })),
            h('div', { className: 'ec-note' }, t('groupInboxHint'))),
          h('button', { type: 'button', className: 'ec-icon-btn ec-group-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'), onClick: props.onClose }, '✕')),
        h('div', { className: 'ec-drawer-body' }, body))))
}

export function buildRows(visible, known, statuses, employee, t, activeSessionId, remoteKnown) {
  const rows = visible.map(function (s) {
    const kb = known.get(s.id)
    const bound = !!(kb && kb.bound)
    const st = statuses && typeof statuses.get === 'function' ? statuses.get(s.id) : null
    let summary = ''
    let remoteBusy = false
    if (employee === 'gemini') {
      summary = bound ? (kb.excerpt || t('boundGemini')) : t('noGeminiYet')
    } else if (employee === 'ds_intranet') {
      const entry = remoteKnown && typeof remoteKnown.get === 'function' ? remoteKnown.get(s.id) : null
      const remoteSnap = entry && entry.snapshot ? entry.snapshot : entry
      summary = remoteRowSummary(remoteSnap, s.id, t)
      remoteBusy = entry && entry.busy !== undefined ? !!entry.busy : remoteRowBusy(remoteSnap, s.id)
    } else {
      const dir = baseName(s.cwd)
      summary = (dir ? dir + ' · ' : '') + t(dsCodeOfStatus(st).key)
    }
    const running = (!!activeSessionId && activeSessionId === s.id) || !!(kb && (kb.running || kb.activeTurnId))
    const employeeRunning = employee === 'deepseek' ? !!(st && (st.running || pendingKindOf(st)))
      : (employee === 'ds_intranet' ? remoteBusy : running)
    return {
      session: s,
      bound: bound,
      showBind: employee === 'gemini' && bound,
      summary: summary,
      running: running,
      employeeRunning: employeeRunning,
    }
  })
  return rows
}

export function MemoryRepoDrawer({ t, onClose }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = function () {
    return getJsonSameOrigin('/agy-panel/api/memory-repo/summary').then(setData)
  }
  useEffect(function () {
    load().catch(function () { setError('记忆库暂不可用') })
  }, [])
  const revert = function (hash) {
    setBusy(true)
    setError('')
    postJsonRemote('/agy-panel/api/memory-repo/revert', { hash }).then(load)
      .catch(function () { setError('撤销或刷新失败，请检查本地记忆库') })
      .finally(function () { setBusy(false) })
  }
  const [tab, setTab] = useState(0)
  const tabs = ['TA 眼中的你', '共享了解', '近况与归档', '整理记录']
  const members = { deepseek: 'DeepSeek', gemini: 'Gemini', codex: 'ChatGPT' }
  const { sections = {}, stats = {}, commits = [] } = data || {}
  const archiveCount = sections.archivedJournal?.length || 0
  const time = stamp => stamp ? new Date(stamp).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }) : ''
  const empty = text => h('p', { className: 'ec-mem-quiet' }, text)
  const entries = rows => rows?.length ? h('ul', { className: 'ec-mem-items' }, rows.map(row =>
    h('li', { key: row.id, 'data-major': row.importance >= 4 }, row.summary))) : empty('还在慢慢熟悉中…')
  function journal(rows) {
    if (!rows?.length) return empty('这段时间还没有日记。')
    const dates = new Map()
    for (const row of rows) {
      if (!dates.has(row.eventDate)) dates.set(row.eventDate, [])
      dates.get(row.eventDate).push(row)
    }
    return [...dates].map(([date, items]) => h('section', { key: date, className: 'ec-mem-day' },
      h('time', null, date), entries(items)))
  }
  function content() {
    if (tab === 0) return Object.entries(members).map(([kind, name]) =>
      h('section', { key: kind, className: 'ec-mem-card' },
        h('header', null, h(Avatar, { kind, size: 34, alt: name }),
          h('div', null, h('strong', null, name), h('small', null, '由 ' + name + ' 自行提炼')),
          h('time', null, time(sections.bondLastUpdatedAt?.[kind]))),
        entries(sections.bonds?.[kind])))
    if (tab === 1) return h('section', { className: 'ec-mem-card' },
      h('strong', null, '我们共同记住的事'), h('small', null, '由 DSH 从相处中整理'), entries(sections.core))
    if (tab === 2) return h('section', { className: 'ec-mem-card' }, journal(sections.recentJournal),
      h('details', null, h('summary', null, archiveCount >= 20 ? '已归档回忆（最近 20 条）' : '已归档回忆（' + archiveCount + ' 条）'),
        journal(sections.archivedJournal)))
    return commits.length ? commits.map(c => {
      const match = c.message.match(/^(distill|consolidate)\(([^)]+)\):\s*(.*)$/)
      const scope = match?.[2]
      const source = members[scope] || (scope === 'journal' ? '日记' : '共享')
      return h('section', { key: c.hash, className: 'ec-mem-day' },
        h('header', null, h('b', null, (match?.[1] === 'consolidate' ? '自动整理 · ' : '') + source),
          h('time', null, time(c.date)),
          c.reverted ? h('small', null, '已撤销') : h('button', { type: 'button', className: 'ec-link', disabled: busy,
            onClick: () => revert(c.hash) }, t('memoryRepoRevert'))),
        h('p', null, match?.[3] || c.message))
    }) : empty('还没有整理记录。')
  }
  const values = [stats.activeCore, Object.values(stats.activeBonds || {}).reduce((a,b) => a + b, 0),
    stats.activeJournal, stats.archivedTotal]
  return h('div', { className: 'ec-drawer-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: onClose }),
    h('aside', { className: 'ec-drawer ec-memory', role: 'dialog', 'aria-label': t('memoryRepoTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-headcol' }, h('strong', null, t('memoryRepoTitle')),
          h('small', null, '由 DSH 与各位成员在相处中慢慢沉淀与整理')),
        h('button', { type: 'button', className: 'ec-link', onClick: onClose }, t('dismiss'))),
      error ? h('div', { className: 'ec-errorbar', role: 'alert' }, error) : null,
      data ? h(React.Fragment, null,
        h('div', { className: 'ec-mem-stats' }, ['共享印象', '专属印象', '近期日记', '已归档回忆'].map((label,i) =>
          h('div', { key: label }, h('strong', null, values[i] || 0), h('small', null, label)))),
        h('div', { className: 'ec-mem-actions' },
          h('small', null, stats.lastConsolidatedAt ? '上次整理 ' + time(stats.lastConsolidatedAt) : '等待首次整理'),
          h('button', { type: 'button', className: 'ec-link', title: data.repoDir,
            onClick: () => copyText(data.repoDir).catch(() => setError(t('clipboardFailed'))) }, t('memoryRepoCopy')),
          h('button', { type: 'button', className: 'ec-link ec-file-link', title: t('groupRevealTitle', { path: data.repoDir }),
            onClick: () => revealPath(data.repoDir, {}).catch(err => setError(revealErrorText(t, err))) }, t('revealInExplorer'))),
        h('div', { className: 'ec-mem-tabs', role: 'group', 'aria-label': '记忆分类' },
          tabs.map((name, i) => h('button', { type: 'button', key: name, 'aria-pressed': tab === i, onClick: () => setTab(i) }, name))),
        h('div', { key: tab, className: 'ec-drawer-body' }, content()))
        : !error && h(Spinner)))
}
