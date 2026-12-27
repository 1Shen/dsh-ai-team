// Shared composer shell for Gemini / ChatGPT / intranet / group composers.
// Keeps every member's own state, send guards and trailing seats, while
// rendering the common outer wrap, error bar, native card/textarea and bottom
// row. Rendered as a plain helper so the DOM tree stays identical to the
// pre-dedup components (no extra wrapper element).
import React from 'react'
const h = React.createElement

export function SharedComposerShell(props) {
  const t = props.t
  const textarea = Object.assign({
    className: 'ec-textarea ec-native-input',
    rows: 1,
    value: props.draft,
    spellCheck: false,
  }, props.textareaProps || {})
  const errorBar = props.error
    ? h('div', { className: 'ec-composer-error', role: 'alert' },
      h('span', null, props.error),
      props.showDismiss === false ? null : h('button', {
        type: 'button', className: 'ec-icon-btn', title: t('dismiss'), 'aria-label': t('dismiss'),
        onClick: props.onDismissError,
      }, '✕'))
    : null
  return h('div', { className: props.wrapClassName, 'data-native-composer': props.dataNative },
    props.top || null,
    errorBar,
    h('div', { className: 'ec-composer ec-native-card' },
      h('textarea', textarea),
      props.menu || null,
      h('div', { className: 'ec-composer-bottom ec-native-row' + (props.voiceActive ? ' ec-native-row--voice' : '') },
        props.hint ? h('div', { className: 'ec-composer-tools ec-composer-hint' }, props.hint) : h('div', { className: 'ec-composer-tools' }),
        h('div', { className: 'ec-native-trailing' }, props.trailing))),
    props.dock === undefined
      ? h('div', { className: 'ec-native-composer-dock', 'data-composer-dock': '', 'aria-hidden': 'true' })
      : props.dock)
}
