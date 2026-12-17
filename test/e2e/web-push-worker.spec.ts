import { expect, test } from '@playwright/test'

// These tests use a real service worker, MessageChannel and IndexedDB. No push
// subscription or external push service is needed to check the owner handshake.

test('language preference reaches a newly installed worker and stays separate from its owner', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }))
  await page.route('https://fonts.gstatic.com/**', route => route.abort())
  await page.goto('/onboarding')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByRole('radio', { name: 'English', exact: true }).check()
  await page.evaluate(async () => {
    const source = '/_nuxt/utils/webPush.ts'
    const { pushRegistration, setPushOwner } = await import(source)
    await setPushOwner(await pushRegistration(true), 'language-test-owner')
  })
  const preference = (key: string) => page.evaluate(key => new Promise<string>((resolve, reject) => {
    const request = indexedDB.open('dompet-santai-push-owner-v1', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('settings')
      const value = transaction.objectStore('settings').get(key)
      transaction.oncomplete = () => { db.close(); resolve(value.result) }
    }
  }), key)
  await expect.poll(() => preference('language')).toBe('en')
  expect(await preference('owner')).toBe('language-test-owner')
  await page.reload()
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await expect(page.getByRole('radio', { name: 'English', exact: true })).toBeChecked()
  await page.getByRole('radio', { name: 'Bahasa Indonesia', exact: true }).check()
  await expect.poll(() => preference('language')).toBe('id')
  expect(await preference('owner')).toBe('language-test-owner')
})
test('push worker stores and clears the account binding in real browser storage', async ({ page }) => {
  await page.goto('/offline.html')
  const saved = await page.evaluate(async () => {
    const source = '/_nuxt/utils/webPush.ts'
    const { pushRegistration, setPushOwner } = await import(source)
    const registration = await pushRegistration(true)
    await setPushOwner(registration, 'device-account')
    return { state: registration.active.state, script: new URL(registration.active.scriptURL).pathname }
  })
  expect(saved).toEqual({ state: 'activated', script: '/push-sw.js' })
  await page.reload()
  const owner = () => page.evaluate(() => new Promise<string>((resolve, reject) => {
    const request = indexedDB.open('dompet-santai-push-owner-v1', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('settings')
      const value = transaction.objectStore('settings').get('owner')
      transaction.oncomplete = () => { db.close(); resolve(value.result) }
    }
  }))
  expect(await owner()).toBe('device-account')
  await page.evaluate(async () => {
    const source = '/_nuxt/utils/webPush.ts'
    const { pushRegistration, setPushOwner } = await import(source)
    await setPushOwner(await pushRegistration(), '')
  })
  expect(await owner()).toBe('')
})

test('push worker upgrade waits for the new worker while an old worker controls the open page', async ({ page }) => {
  await page.goto('/offline.html')
  await page.evaluate(async () => {
    // A worker without the PUSH_OWNER handler simulates a previously installed
    // PWA version. The isolated browser context is discarded after this test.
    await navigator.serviceWorker.register('/receipt-ocr-worker.js', { scope: '/' })
    await navigator.serviceWorker.ready
  })
  await page.reload()
  expect(await page.evaluate(() => new URL(navigator.serviceWorker.controller!.scriptURL).pathname)).toBe('/receipt-ocr-worker.js')
  const saved = await page.evaluate(async () => {
    const source = '/_nuxt/utils/webPush.ts'
    const { pushRegistration, setPushOwner } = await import(source)
    const registration = await pushRegistration(true)
    await setPushOwner(registration, 'upgraded-account')
    return { state: registration.active.state, script: new URL(registration.active.scriptURL).pathname }
  })
  expect(saved).toEqual({ state: 'activated', script: '/push-sw.js' })
})

test('push worker returns an explicit storage failure to the page', async ({ page }) => {
  await page.goto('/offline.html')
  const message = await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      // A newer DB version forces a real VersionError in the worker. This
      // checks error propagation without relying on browser permission mocks.
      const request = indexedDB.open('dompet-santai-push-owner-v1', 2)
      request.onsuccess = () => { request.result.close(); resolve() }
      request.onerror = () => reject(request.error)
    })
    const source = '/_nuxt/utils/webPush.ts'
    const { pushRegistration, setPushOwner } = await import(source)
    try { await setPushOwner(await pushRegistration(true), 'blocked-account'); return '' }
    catch (error) { return (error as Error).message }
  })
  expect(message).toBe('Pengaturan notifikasi belum dapat disimpan di browser. Izinkan penyimpanan situs lalu coba lagi.')
})
