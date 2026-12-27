import test from 'node:test'
import assert from 'node:assert/strict'
import { GROUP_WRITE_PATHS } from '../gateway/routes-group.mjs'
test('handoff trigger and cancel-auto routes are registered', () => {
  assert.deepEqual(GROUP_WRITE_PATHS.filter(p => p.includes('/handoff/')), [
    '/agy-panel/api/group/handoff/trigger',
    '/agy-panel/api/group/handoff/cancel-auto',
  ])
})
