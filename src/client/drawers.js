import React from 'react'
const h = React.createElement
const useState = React.useState
const useEffect = React.useEffect
import { REMOTE_ACTIVE_STATES } from './i18n.js'
import { baseName, copyText, dsCodeOfStatus, fmtTime, getJsonSameOrigin, groupInboxSummaryOf, groupInboxTypeLabel, groupInboxWhen, groupInboxWhere, pendingKindOf, postJsonRemote, remoteRowBusy, remoteRowSummary, remoteStateKey, remoteTypeKey } from './api.js'
import { CollapsibleText, EcErrorBoundary, Spinner, revealErrorText, revealPath } from './primitives.js'

export function RemoteTaskPill(props) {
  const t = props.t
  const state = typeof props.state === 'string' ? props.state : ''
  const key = remoteStateKey(state)
  const known = key !== 'remoteStateUnknown'
  const cls = state === 'pending' ? 'warn'
    : REMOTE_ACTIVE_STATES.indexOf(state) !== -1 ? 'running'
      : state === 'completed' ? 'ok'
        : (state === 'failed' || state === 'denied' || state === 'expired') ? 'failed' : 'idle'
  const spin = cls === 'running'
  const dotStyle = cls === 'warn' ? { background: 'var(--dsw-alias-state-warn-primary)' }
    : cls === 'failed' ? { background: 'var(--dsw-alias-state-error-primary)' }
      : cls === 'idle' ? { background: 'var(--dsw-alias-state-idle-primary)' } : undefined
  return h('span', { className: 'ec-pill ec-pill--' + cls },
    spin ? h(Spinner) : h('span', { className: 'ec-pill-dot', style: dotStyle }),
    h('span', null, t(key)),
    !known && state ? h('span', { className: 'ec-remote-rawstate' }, ' ' + String(state).slice(0, 40)) : null)
}

export function RemoteRecordCard(props) {
  const t = props.t
  const r = props.record || {}
  const state = typeof r.state === 'string' ? r.state : ''
  const kids = []
  const head = [h('span', { key: 'type', className: 'ec-remote-chip' }, t(remoteTypeKey(r.type))), h(RemoteTaskPill, { key: 'state', t: t, state: state })]
  if (r.source === 'tool') head.push(h('span', { key: 'via', className: 'ec-source-tag' }, t('remoteViaDeepSeek')))
  if (r.created_at) head.push(h('span', { key: 'time', className: 'ec-remote-meta' }, fmtTime(r.created_at)))
  kids.push(h('div', { key: 'head', className: 'ec-remote-record-head' }, head))
  if (typeof r.title === 'string' && r.title) kids.push(h('div', { key: 'title', className: 'ec-remote-record-title' }, r.title))
  if (typeof r.user_text === 'string' && r.user_text) {
    kids.push(h(CollapsibleText, { key: 'user_text', t: t, text: r.user_text, className: 'ec-remote-record-text' }))
  }
  if (typeof r.progress === 'string' && r.progress && state !== 'completed' && state !== 'failed' && state !== 'denied' && state !== 'expired') {
    kids.push(h(CollapsibleText, { key: 'progress', t: t, text: r.progress, className: 'ec-remote-record-text' }))
  }
  if (typeof r.result === 'string' && r.result) {
    kids.push(h(CollapsibleText, { key: 'result', t: t, text: r.result, className: 'ec-remote-record-text' }))
  }
  if (typeof r.error === 'string' && r.error) {
    kids.push(h('div', { key: 'error', className: 'ec-error-item', role: 'alert' }, r.error))
  }
  const meta = []
  if (r.workspace) meta.push(t('remoteWorkspaceTag', { name: String(r.workspace) }))
  if (r.approval === 'intranet') meta.push(t('remoteApprovalIntranetTag'))
  else if (r.approval === 'local') meta.push(t('remoteApprovalLocalTag'))
  if (r.finished_at) meta.push(fmtTime(r.finished_at))
  if (meta.length) kids.push(h('div', { key: 'meta', className: 'ec-remote-record-meta' }, meta.join(' · ')))
  return h('div', { className: 'ec-remote-record' }, kids)
}

export function RemoteRecordsDrawerInner(props) {
  const t = props.t
  useEffect(function () {
    const onKey = function (e) {
      if (e && e.key === 'Escape' && typeof props.onClose === 'function') props.onClose()
    }
    if (typeof document !== 'undefined') document.addEventListener('keydown', onKey)
    return function () {
      if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey)
    }
  }, [props.onClose])
  const data = props.data || null
  const records = data && Array.isArray(data.records) ? data.records.slice(0, 30) : []
  let body
  if (!data) {
    if (props.loading) body = h('div', { className: 'ec-remote-loading' }, h(Spinner), h('span', null, t('remoteRecordsLoading')))
    else if (props.error) {
      body = h('div', { className: 'ec-errorbar', role: 'alert' },
        h('span', null, t('remoteRecordsError', { msg: String(props.error) })),
        typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null)
    } else body = h('div', { className: 'ec-remote-empty' }, h('div', { className: 'ec-empty-title' }, t('remoteRecordsEmpty')))
  } else {
    const kids = []
    if (props.error) {
      kids.push(h('div', { key: 'err', className: 'ec-errorbar', role: 'alert' },
        h('span', null, t('remoteRecordsError', { msg: String(props.error) })),
        typeof props.onReload === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: props.onReload }, t('retry')) : null))
    }
    if (!records.length) {
      kids.push(h('div', { key: 'empty', className: 'ec-remote-empty' },
        h('div', { className: 'ec-empty-title' }, t('remoteRecordsEmpty')),
        h('div', { className: 'ec-empty-hint' }, t('remoteRecordsEmptyHint'))))
    } else {
      kids.push(h('div', { key: 'list', className: 'ec-remote-records-list' }, records.map(function (r, i) {
        const key = r && r.id ? String(r.id) : ('record-' + i)
        return h(RemoteRecordCard, { key: key, t: t, record: r, now: props.now })
      })))
    }
    body = kids
  }
  return h('div', { className: 'ec-drawer-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
    h('aside', { className: 'ec-drawer ec-remote-records-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('remoteRecordsTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-headcol' },
          h('div', { className: 'ec-drawer-title' }, t('remoteRecordsTitle')),
          h('div', { className: 'ec-remote-meta' }, t('remoteRecordsSubtitle'))),
        h('button', {
          type: 'button', className: 'ec-icon-btn ec-remote-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'),
          onClick: props.onClose,
        }, '✕')),
      h('div', { className: 'ec-drawer-body' }, body)))
}

export function RemoteRecordsDrawer(props) {
  const t = props.t
  return h(EcErrorBoundary, {
    renderFallback: function (err, retry) {
      const msg = String((err && err.message) || err || '').slice(0, 200)
      return h('div', { className: 'ec-drawer-layer' },
        h('div', { className: 'ec-drawer-mask', onClick: props.onClose }),
        h('aside', { className: 'ec-drawer ec-remote-records-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('remoteRecordsTitle') },
          h('div', { className: 'ec-drawer-head' },
            h('div', { className: 'ec-drawer-title' }, t('remoteRecordsTitle')),
            h('button', {
              type: 'button', className: 'ec-icon-btn ec-remote-drawer-close', title: t('dismiss'), 'aria-label': t('dismiss'),
              onClick: props.onClose,
            }, '✕')),
          h('div', { className: 'ec-drawer-body' },
            h('div', { className: 'ec-errorbar', role: 'alert' },
              h('span', null, t('remoteRecordsError', { msg: msg })),
              typeof retry === 'function' ? h('button', { type: 'button', className: 'ec-link', onClick: retry }, t('retry')) : null))))
    },
  }, h(RemoteRecordsDrawerInner, props))
}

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

// v8 fixed-height room mode strip: group (all employees) + each employee's
// private thread inside the same room. Switching never changes the room row.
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
  const preview = function (file, value) {
    return h('details', { key: file }, h('summary', null, file),
      h('pre', { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, value))
  }
  return h('div', { className: 'ec-drawer-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: onClose }),
    h('aside', { className: 'ec-drawer ec-inbox-drawer', role: 'dialog', 'aria-label': t('memoryRepoTitle') },
      h('div', { className: 'ec-drawer-head' }, h('strong', null, t('memoryRepoTitle')),
        h('button', { type: 'button', className: 'ec-link', onClick: onClose }, t('dismiss'))),
      h('div', { className: 'ec-drawer-body' },
        error ? h('div', { role: 'alert' }, error) : null,
        data ? h('div', null, h('code', null, data.repoDir),
          h('button', { type: 'button', className: 'ec-link', onClick: function () {
            copyText(data.repoDir).catch(function () { setError(t('clipboardFailed')) })
          } }, t('memoryRepoCopy')),
          h('button', { type: 'button', className: 'ec-link ec-file-link', title: t('groupRevealTitle', { path: data.repoDir }), onClick: function () {
            revealPath(data.repoDir, {}).then(function () {}, function (err) { setError(revealErrorText(t, err)) })
          } }, t('revealInExplorer')),
          preview('user_core.md', data.files.userCore),
          Object.keys(data.files.bonds).map(id => preview('bonds/' + id + '.md', data.files.bonds[id])),
          preview('journal · 最近月份', data.files.latestJournal),
          h('h4', null, '最近提交'),
          data.commits.map(c => h('div', { key: c.hash }, c.hash.slice(0, 7) + ' ' + c.message,
            c.message.startsWith('distill(') ? h('button', { type: 'button', className: 'ec-link',
              disabled: busy, onClick: function () { revert(c.hash) } }, t('memoryRepoRevert')) : null)))
          : null)))
}
