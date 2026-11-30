import { expect, test } from './auth-fixture'
import { signInFinance } from './finance-session-fixture'

test('a cache write waiting for IndexedDB cannot reactivate the account after logout', async ({ page }) => {
  await page.addInitScript(() => {
    const held: Array<() => void> = []
    const state = window as any
    state.__cacheOpensHeld = 0
    state.__cacheConnectionClosed = false
    state.__releaseCacheOpens = () => { for (const release of held.splice(0)) release() }
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function(name, version) {
      const request = version === undefined ? open.call(this, name) : open.call(this, name, version)
      if (name === 'dompet-santai-readonly-cache') {
        Object.defineProperty(request, 'onsuccess', { configurable: true, set(handler) {
          request.addEventListener('success', () => {
            held.push(() => handler.call(request, new Event('success')))
            state.__cacheOpensHeld++
          }, { once: true })
        } })
      }
      return request
    }
    const close = IDBDatabase.prototype.close
    IDBDatabase.prototype.close = function() {
      close.call(this)
      if (this.name === 'dompet-santai-readonly-cache') state.__cacheConnectionClosed = true
    }
  })
  await signInFinance(page)
  await expect.poll(() => page.evaluate(() => (window as any).__cacheOpensHeld)).toBeGreaterThan(0)
  await page.locator('.desktop-sidebar__brand').getByRole('button', { name: 'Edit profil', exact: true }).click()
  const profile = page.getByRole('dialog', { name: 'Edit profil', exact: true })
  await profile.getByRole('button', { name: 'Keluar Akun', exact: true }).click()
  await profile.getByRole('button', { name: 'Ya, Keluar Akun', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.evaluate(() => (window as any).__releaseCacheOpens())
  await expect.poll(() => page.evaluate(() => (window as any).__cacheConnectionClosed)).toBe(true)
  expect(await page.evaluate(() => localStorage.getItem('dompet-santai-offline-owner'))).toBeNull()
})
