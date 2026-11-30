import { expect, test } from './auth-fixture'
import { financeOwner, signInFinance } from './finance-session-fixture'

test('production service worker serves the cached account snapshot after a full offline navigation', async ({ page, context }) => {
  test.setTimeout(60000)
  const diagnostics = await context.newCDPSession(page)
  await diagnostics.send('ServiceWorker.enable')
  diagnostics.on('ServiceWorker.workerErrorReported', ({ errorMessage }) => console.log('PWA worker error:', errorMessage.errorMessage))
  await page.addInitScript(owner => {
    const now = new Date(), date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
    localStorage.setItem('dompet-santai-settings-v1:' + owner, JSON.stringify({ version: 1, revision: 0, openingBalances: { cash: 50000, bank: 0, ewallet: 0, savings: 0 }, activeAccounts: ['cash'], theme: 'dark', reminders: { notes: false, time: '20:00', savings: false } }))
    localStorage.setItem('dompet-santai-notes-v1:' + owner, JSON.stringify([{ id: 'pwa-note', type: 'expense', category: 'food', account: 'cash', amount: 5000, description: 'Catatan PWA produksi', date, createdAt: now.toISOString() }]))
  }, financeOwner)
  await page.goto('/login')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js'), undefined, { timeout: 30000 }).catch(async error => {
    console.log('PWA registration state:', await page.evaluate(async () => ({
      controller: navigator.serviceWorker.controller?.scriptURL,
      registrations: (await navigator.serviceWorker.getRegistrations()).map(registration => ({ scope: registration.scope, active: registration.active?.state, installing: registration.installing?.state, waiting: registration.waiting?.state })),
      caches: await caches.keys(),
    })))
    throw error
  })
  await signInFinance(page)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('dompet-santai-offline-owner'))).toBe(financeOwner)
  await context.setOffline(true)
  const response = await page.goto('/riwayat?offline-proof=1')
  expect(response?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: 'Dompet Santai sedang offline' })).toBeVisible()
  await expect(page.locator('#cache-status')).toContainText('Terakhir diperbarui')
  await expect(page.locator('#recent-notes')).toContainText('Catatan PWA produksi')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
