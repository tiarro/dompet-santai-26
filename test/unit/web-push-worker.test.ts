import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

async function worker(owner = 'current', storageBlocked = false) {
  const handlers: Record<string, (event: any) => void> = {}
  const showNotification = vi.fn()
  const openWindow = vi.fn()
  const settings = new Map([['owner', owner]])
  const request: any = { result: { transaction: () => {
    const transaction: any = { objectStore: () => ({ get: (key: string) => ({ result: settings.get(key) }), put: (value: string, key: string) => { settings.set(key, value); return {} } }) }
    queueMicrotask(() => transaction.oncomplete())
    return transaction
  }, close: () => {} } }
  const skipWaiting = vi.fn(async () => {}), claim = vi.fn(async () => {})
  const self = { addEventListener: (name: string, callback: (event: any) => void) => { handlers[name] = callback }, skipWaiting,
    registration: { showNotification }, location: { origin: 'https://app.example' }, clients: { claim, matchAll: async () => [], openWindow } }
  runInNewContext(readFileSync('public/push-sw.js', 'utf8'), { self, indexedDB: { open: () => {
    if (storageBlocked) throw new Error('Storage blocked')
    queueMicrotask(() => request.onsuccess()); return request
  } }, Date, URL })
  async function push(data: unknown) {
    let pending: Promise<unknown> | undefined
    handlers.push!({ data: { json: () => data }, waitUntil: (promise: Promise<unknown>) => { pending = promise } })
    await pending
  }
  return { handlers, showNotification, openWindow, push, skipWaiting, claim }
}
describe('push worker account and expiry guards', () => {
  it('persists English separately from the owner and uses it for device reminders', async () => {
    const w = await worker()
    let pending: Promise<unknown> | undefined
    w.handlers.message!({ data: { type: 'APP_LANGUAGE', language: 'en' }, ports: [], waitUntil: (promise: Promise<unknown>) => { pending = promise } })
    await pending
    await w.push({ kind: 'notes', owner: 'someone-else', expiresAt: Date.now() + 60000 })
    expect(w.showNotification).not.toHaveBeenCalled()
    await w.push({ kind: 'notes', owner: 'current', date: '2026-12-11', expiresAt: Date.now() + 60000 })
    expect(w.showNotification).toHaveBeenCalledWith('Have you added an entry today?', expect.objectContaining({ lang: 'en', body: expect.stringContaining('record your income') }))
  })
  it('activates updates while a previous app tab stays open', async () => {
    const w = await worker()
    const pending: Promise<unknown>[] = []
    const event = { waitUntil: (promise: Promise<unknown>) => pending.push(promise) }
    w.handlers.install!(event)
    w.handlers.activate!(event)
    await Promise.all(pending)
    expect(w.skipWaiting).toHaveBeenCalledOnce()
    expect(w.claim).toHaveBeenCalledOnce()
  })
  it('reports failed persistence instead of silently dropping the reply', async () => {
    const w = await worker('current', true)
    let pending: Promise<unknown> | undefined
    const reply = vi.fn()
    w.handlers.message!({ data: { type: 'PUSH_OWNER', owner: 'account' }, ports: [{ postMessage: reply }], waitUntil: (promise: Promise<unknown>) => { pending = promise } })
    await pending
    expect(reply).toHaveBeenCalledWith({ saved: false })
  })
  it('shows only current account reminders before expiry', async () => {
    const w = await worker()
    const payload = { kind: 'notes', owner: 'current', date: '2026-11-23', expiresAt: Date.now() + 60000 }
    await w.push({ ...payload, owner: 'someone-else' })
    await w.push({ ...payload, expiresAt: Date.now() - 1 })
    await w.push({ ...payload, kind: 'unknown' })
    expect(w.showNotification).not.toHaveBeenCalled()
    await w.push(payload)
    expect(w.showNotification).toHaveBeenCalledWith('Sudah mencatat hari ini?', expect.objectContaining({ tag: 'dompet-santai-notes-2026-11-23', data: { url: '/?pengingat=catatan' } }))
  })
  it('suppresses the previous account after owner cleanup', async () => {
    const w = await worker()
    let pending: Promise<unknown> | undefined
    w.handlers.message!({ data: { type: 'PUSH_OWNER', owner: '' }, ports: [{ postMessage: vi.fn() }], waitUntil: (promise: Promise<unknown>) => { pending = promise } })
    await pending
    await w.push({ kind: 'notes', owner: 'current', expiresAt: Date.now() + 60000 })
    expect(w.showNotification).not.toHaveBeenCalled()
  })
})
