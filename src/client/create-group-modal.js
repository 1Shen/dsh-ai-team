import React from 'react'
import { baseName } from './format.js'
import { remoteErrorText } from './api.js'

const useState = React.useState
const useEffect = React.useEffect
const h = React.createElement

export function CreateGroupModal(props) {
  const t = props.t
  const [name, setName] = useState('')
  const [cwd, setCwd] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const open = !!props.open
  useEffect(function () {
    if (!open) return
    setName('')
    setCwd('')
    setError('')
    setBusy(false)
  }, [open])
  if (!open) return null
  const workspaces = props.workspaces && Array.isArray(props.workspaces.items) ? props.workspaces.items : []
  const pickWorkspace = function (path) {
    const next = String(path || '')
    setCwd(next)
    if (!name.trim() && next) setName(baseName(next))
    setError('')
  }
  const onCwdInput = function (value) {
    setCwd(value)
    if (!name.trim() && value.trim()) setName(baseName(value.trim()))
    if (error) setError('')
  }
  const submit = function () {
    if (busy) return
    const cleanName = name.trim()
    const cleanCwd = cwd.trim()
    if (!cleanName || cleanName.length > 80) { setError(t('groupNameInvalid', { max: 80 })); return }
    if (!cleanCwd) { setError(t('createGroupCwdRequired')); return }
    setBusy(true)
    setError('')
    Promise.resolve().then(function () { return props.onSubmit({ name: cleanName, cwd: cleanCwd }) }).then(function () {
      setBusy(false)
      props.onClose()
    }, function (err) {
      setBusy(false)
      setError(remoteErrorText(t, err, 'createGroupFailed'))
    })
  }
  return h('div', { className: 'ec-drawer-layer ec-group-modal-layer ec-create-group-layer' },
    h('div', { className: 'ec-drawer-mask', onClick: function () { if (!busy && typeof props.onClose === 'function') props.onClose() } }),
    h('div', { className: 'ec-group-modal ec-create-group-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('createGroupTitle') },
      h('div', { className: 'ec-drawer-head' },
        h('div', { className: 'ec-drawer-title' }, t('createGroupTitle')),
        h('button', { type: 'button', className: 'ec-icon-btn ec-create-group-close', title: t('dismiss'), 'aria-label': t('dismiss'), disabled: busy, onClick: function () { if (!busy && typeof props.onClose === 'function') props.onClose() } }, '✕')),
      h('div', { className: 'ec-group-modal-body' },
        error ? h('div', { className: 'ec-errorbar ec-create-group-error', role: 'alert' }, h('span', null, error)) : null,
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupNameLabel')),
          h('input', { type: 'text', className: 'ec-group-input ec-create-group-name', value: name, maxLength: 80, disabled: busy, placeholder: t('groupNamePlaceholder'), onChange: function (e) { setName(e && e.target ? e.target.value : ''); if (error) setError('') } })),
        h('div', { className: 'ec-note' }, t('groupNameHint', { max: 80 })),
        h('label', { className: 'ec-group-field' }, h('span', null, t('groupWorkspaceLabel')),
          h('input', { type: 'text', className: 'ec-group-input ec-create-group-cwd', value: cwd, disabled: busy, placeholder: t('groupWorkspacePlaceholder'), onChange: function (e) { onCwdInput(e && e.target ? e.target.value : '') } })),
        workspaces.length ? h('div', { className: 'ec-create-group-workspaces' },
          h('div', { className: 'ec-note' }, t('groupWorkspaceExisting')),
          workspaces.filter(function (w) { return w && typeof w.path === 'string' && w.path }).map(function (w) {
            const active = cwd === w.path
            return h('button', {
              key: w.workspaceId || w.path, type: 'button', disabled: busy,
              className: 'ec-create-group-ws' + (active ? ' ec-create-group-ws--active' : ''),
              title: w.path, onClick: function () { pickWorkspace(w.path) },
            }, h('span', { className: 'ec-create-group-ws-name' }, w.title || baseName(w.path)), h('span', { className: 'ec-create-group-ws-path' }, w.path))
          })) : null,
        h('div', { className: 'ec-group-modal-actions' },
          h('button', { type: 'button', className: 'ec-btn ec-create-group-cancel', disabled: busy, onClick: function () { if (!busy && typeof props.onClose === 'function') props.onClose() } }, t('cancel')),
          h('button', { type: 'button', className: 'ec-btn ec-btn--primary ec-create-group-submit', disabled: busy, onClick: submit }, busy ? t('groupCreating') : t('createGroupSubmit'))))))
}

export default CreateGroupModal
