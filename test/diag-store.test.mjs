// Synthetic numeric strings for redaction tests only.
const sampleDigits1 = String(1).padStart(8, '0')
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createDiagResource, createDiagStore, DIAG_READ_PATH, DIAG_WRITE_PATH } from '../diag-store.js'

function makeTmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-diag-test-'))
}

test('diag-store: writes host/client telemetry atomically and redacts secrets', () => {
  const dir = makeTmpDir()
  try {
    const store = createDiagStore(dir, { pluginVersion: '0.14.0' })
    store.updateHost({
      web_protocol: 'http:',
      web_port: 56126,
      rooms_count: 4,
      services: { webServer: true, sessionController: true, 'bad key!': true },
    })
    store.recordClientReport({
      reason: 'page-state',
      theme: 'dark',
      viewport: { width: 2560, height: 1440, dpr: 1 },
      active: { panel: 'employees', employee: 'gemini', group_mode: false, room_mode: 'dm:gemini', layout_mode: 'wide', has_session: true },
      slots: { 'conversation.composer.bar': true, 'invalid slot!': true },
      dom_metrics: [
        {
          key: 'ec_native_card',
          selector: '.ec-native-composer .ec-composer',
          present: true,
          rect: { x: 10, y: 20, width: 912.345, height: 88 },
          style: { borderRadius: '16px', boxShadow: '0 2px 8px', ignoredProp: 'nope' },
        },
      ],
      errors: [
        { source: 'window.error', message: 'failed with Bearer abcdef12345678 and sk-secret1234567890 and /relay ' + sampleDigits1 },
      ],
    })

    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'desktop-diag.json'), 'utf8'))
    assert.equal(onDisk.host.plugin_version, '0.14.0')
    assert.equal(onDisk.host.web_port, 56126)
    assert.equal(onDisk.host.services.webServer, true)
    assert.equal('bad key!' in onDisk.host.services, false)
    assert.equal(onDisk.client.theme, 'dark')
    assert.equal(onDisk.client.slots['conversation.composer.bar'], true)
    assert.equal('invalid slot!' in onDisk.client.slots, false)
    assert.equal(onDisk.client.dom_metrics.length, 1)
    assert.equal(onDisk.client.dom_metrics[0].rect.width, 912.35)
    assert.equal('ignoredProp' in onDisk.client.dom_metrics[0].style, false)
    assert.equal(onDisk.client.errors.length, 1)
    const msg = onDisk.client.errors[0].message
    assert.ok(!msg.includes('abcdef12345678'))
    assert.ok(!msg.includes('sk-secret1234567890'))
    assert.ok(!msg.includes(sampleDigits1))
    assert.ok(msg.includes('[REDACTED]'))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('diag-store: client active reports only codex readiness booleans (no credentials/paths/accountId)', () => {
  const dir = makeTmpDir()
  try {
    const store = createDiagStore(dir, { pluginVersion: '0.24.0' })
    const client = store.recordClientReport({
      reason: 'heartbeat',
      theme: 'dark',
      active: {
        panel: 'employees',
        employee: 'codex',
        group_mode: false,
        room_mode: 'dm:codex',
        layout_mode: 'wide',
        has_session: true,
        codex_available: true,
        codex_logged_in: true,
        codex_quota_ok: false,
        codex_token: 'sk-secret123456',
        accountId: 'acct-123',
      },
    })
    assert.equal(client.active.codex_available, true)
    assert.equal(client.active.codex_logged_in, true)
    assert.equal(client.active.codex_quota_ok, false)
    assert.equal('codex_token' in client.active, false)
    assert.equal('accountId' in client.active, false)

    // Non-boolean values are normalized to null and never persisted as text.
    const client2 = store.recordClientReport({
      active: {
        panel: 'employees',
        employee: 'codex',
        codex_available: 'not logged in: token=abc',
        codex_logged_in: { accountId: 'acct-999' },
        codex_quota_ok: undefined,
      },
    })
    assert.equal(client2.active.codex_available, null)
    assert.equal(client2.active.codex_logged_in, null)
    assert.equal(client2.active.codex_quota_ok, null)
    const raw = fs.readFileSync(path.join(dir, 'desktop-diag.json'), 'utf8')
    assert.equal(raw.includes('sk-secret123456'), false)
    assert.equal(raw.includes('acct-123'), false)
    assert.equal(raw.includes('acct-999'), false)
    assert.equal(raw.includes('token=abc'), false)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('diag-resource: enforces loopback/CSRF header on POST and serves GET /api/diag', async () => {
  const dir = makeTmpDir()
  try {
    const store = createDiagStore(dir, { pluginVersion: '0.14.0' })
    let refreshed = 0
    const resource = createDiagResource({
      diagStore: store,
      refreshHost: () => { refreshed++ },
      server: { getPort: () => 56126, getProtocol: () => 'http:' },
    })

    function mockReq(method, url, headersObj, bodyObj) {
      const headers = new Headers({ host: '127.0.0.1:56126', ...headersObj })
      const raw = bodyObj === undefined ? '' : JSON.stringify(bodyObj)
      return { method, url, headers, async text() { return raw } }
    }

    // Missing Origin AND missing custom header on POST -> 403
    const badPostNoHeader = await resource(mockReq('POST', `http://127.0.0.1:56126${DIAG_WRITE_PATH}`, {
      'content-type': 'application/json',
    }, { theme: 'dark' }))
    assert.equal(badPostNoHeader.status, 403)

    // Cross-origin POST -> 403
    const badPostOrigin = await resource(mockReq('POST', `http://127.0.0.1:56126${DIAG_WRITE_PATH}`, {
      'content-type': 'application/json',
      origin: 'http://evil.example',
      'x-dsh-employee-center': '1',
    }, { theme: 'dark' }))
    assert.equal(badPostOrigin.status, 403)

    // Valid POST -> 200
    const okPost = await resource(mockReq('POST', `http://127.0.0.1:56126${DIAG_WRITE_PATH}`, {
      'content-type': 'application/json',
      origin: 'http://127.0.0.1:56126',
      'x-dsh-employee-center': '1',
    }, { reason: 'test', theme: 'light', errors: [{ source: 'test', message: 'boom' }] }))
    assert.equal(okPost.status, 200)
    assert.equal(refreshed, 1)

    // GET /api/diag -> 200 with recorded report
    const getRes = await resource(mockReq('GET', `http://127.0.0.1:56126${DIAG_READ_PATH}`, {
      origin: 'http://127.0.0.1:56126',
    }))
    assert.equal(getRes.status, 200)
    const body = await getRes.json()
    assert.equal(body.ok, true)
    assert.equal(body.diag.client.theme, 'light')
    assert.equal(body.diag.client.errors[0].message, 'boom')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('diag-store: panel_probe keeps jump evidence (stack/reason/plugin flag/landing session), sanitizes secrets and survives reports without probe data', () => {
  const dir = makeTmpDir()
  try {
    const store = createDiagStore(dir, { pluginVersion: '0.18.0' })
    store.recordClientReport({
      reason: 'panel-jump',
      theme: 'dark',
      panel_probe: {
        installed_at: '2026-12-20T11:30:00.000Z',
        active_panel_id: null,
        last_jump: {
          at: '2026-12-20T11:31:00.000Z', from: 'employees', to: null, reason: 'selectPanel',
          plugin_triggered: false, landing_session_id: 'session-11111111-2222-3333-4444-555555555555',
          stack: ['at finishNavigation (app.asar/dsh/x.js:1:1)', 'Authorization: Bearer abcdef12345678'],
          select_stack: ['at ctx.layout.selectPanel', 'at someModule.run (app.asar:9:9)'],
          plugin_intent: 'plugin-openSession', main_keys: ['employees', 'other'],
        },
        events: [
          { seq: 1, at: '2026-12-20T11:31:00.000Z', kind: 'select-panel-call', from: 'employees', to: null, plugin_triggered: true, reason: 'plugin-openSession', stack: ['at openSession (client.js:1:1)'] },
          { seq: 2, at: '2026-12-20T11:31:00.000Z', kind: 'panel-jump', from: 'employees', to: null, plugin_triggered: false, landing_session_id: 'session-abc', stack: ['at x (y:1:1)'], keys: ['a', 'b'] },
          { bad: 'ignored' },
        ],
      },
    })
    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'desktop-diag.json'), 'utf8'))
    const probe = onDisk.client.panel_probe
    assert.equal(probe.installed_at, '2026-12-20T11:30:00.000Z')
    assert.equal(probe.active_panel_id, null)
    assert.equal(probe.last_jump.reason, 'selectPanel')
    assert.equal(probe.last_jump.plugin_triggered, false)
    assert.equal(probe.last_jump.landing_session_id, 'session-11111111-2222-3333-4444-555555555555')
    assert.equal(probe.last_jump.select_stack.length, 2)
    assert.equal(probe.events.length, 3, 'non-object event skipped; object events kept')
    assert.equal(probe.events[0].plugin_triggered, true)
    assert.equal(probe.events[1].landing_session_id, 'session-abc')
    assert.deepEqual(probe.events[1].keys, ['a', 'b'])
    const rawProbe = JSON.stringify(probe)
    assert.equal(rawProbe.includes('abcdef12345678'), false, 'stack secrets redacted')
    assert.ok(rawProbe.includes('[REDACTED]'))

    // A later ordinary report omits panel_probe: the last probe snapshot is preserved.
    store.recordClientReport({ reason: 'page-state', theme: 'light' })
    const after = store.snapshot()
    assert.equal(after.client.panel_probe.last_jump.reason, 'selectPanel')
    assert.equal(after.client.panel_probe.events.length, 3)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('diag-store: codex readiness booleans are whitelisted (boolean|null only) and never carry credentials', () => {
  const dir = makeTmpDir()
  try {
    const store = createDiagStore(dir, { pluginVersion: '0.25.0' })
    let snap = store.snapshot()
    for (const k of ['codex_available', 'codex_logged_in', 'codex_quota_ok']) {
      assert.equal(snap.host[k], null, 'default ' + k + ' is null (not probed yet)')
    }

    store.updateHost({ codex_available: true, codex_logged_in: true, codex_quota_ok: false })
    snap = store.snapshot()
    assert.equal(snap.host.codex_available, true)
    assert.equal(snap.host.codex_logged_in, true)
    assert.equal(snap.host.codex_quota_ok, false)
    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'desktop-diag.json'), 'utf8'))
    assert.equal(onDisk.host.codex_available, true)
    assert.equal(onDisk.host.codex_logged_in, true)
    assert.equal(onDisk.host.codex_quota_ok, false)

    // Only booleans (or explicit null) are accepted: hostile strings/objects
    // are ignored (the prior boolean stays) and never reach disk.
    store.updateHost({
      codex_available: 'token sk-secret123456',
      codex_logged_in: { accountId: 'acct-123', token: 't' },
      codex_quota_ok: undefined,
    })
    snap = store.snapshot()
    assert.equal(snap.host.codex_available, true)
    assert.equal(snap.host.codex_logged_in, true)
    assert.equal(snap.host.codex_quota_ok, false)
    const raw = fs.readFileSync(path.join(dir, 'desktop-diag.json'), 'utf8')
    assert.equal(raw.includes('sk-secret123456'), false)
    assert.equal(raw.includes('acct-123'), false)

    // Probe failure may record explicit null values.
    store.updateHost({ codex_available: null, codex_logged_in: null, codex_quota_ok: null })
    snap = store.snapshot()
    for (const k of ['codex_available', 'codex_logged_in', 'codex_quota_ok']) assert.equal(snap.host[k], null)

    // Existing host fields still update; arbitrary extra keys stay out.
    store.updateHost({ web_protocol: 'http:', web_port: 56126, rooms_count: 7, codex_token: 'sk-nope', host_secret: 'nope' })
    snap = store.snapshot()
    assert.equal(snap.host.web_port, 56126)
    assert.equal(snap.host.rooms_count, 7)
    assert.equal('codex_token' in snap.host, false)
    assert.equal('host_secret' in snap.host, false)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
