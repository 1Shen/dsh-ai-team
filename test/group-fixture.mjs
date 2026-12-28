import fs from 'node:fs'

// Stop background work before waiting on the JSON write chain. In particular,
// restart recovery may queue writes without ever starting a member turn.
export function cleanupGroupFixture(t, dir, store, runner) {
  t.after(async () => {
    runner?.stop()
    await runner?.waitIdle()
    await store.flushAll()
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  })
}
