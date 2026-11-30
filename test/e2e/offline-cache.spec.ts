import { expect, test, type Page } from './auth-fixture'
import { financeOwner, signInFinance } from './finance-session-fixture'

const cacheName = 'dompet-santai-readonly-cache'
const ownerKey = 'dompet-santai-offline-owner'

async function seed(page: Page) {
  await page.addInitScript(owner => {
    const now = new Date(), date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
    const settings = { version: 1, revision: 0, openingBalances: { cash: 100000, bank: 0, ewallet: 0, savings: 0 }, activeAccounts: ['cash'], theme: 'dark', reminders: { notes: false, time: '20:00', savings: false } }
    const notes = [{ id: 'cached-note', type: 'expense', category: 'food', amount: 1000, account: 'cash', date, createdAt: now.toISOString(), description: 'Catatan pribadi akun A' }]
    for (const [kind, value] of Object.entries({ settings, notes })) {
      const key = 'dompet-santai-' + kind + '-v1:' + owner
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value))
    }
  }, financeOwner)
}

async function cached(page: Page, owner = financeOwner) {
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), ownerKey)).toBe(owner)
  return page.evaluate(({ name, id }) => new Promise<any>((resolve, reject) => {
    const open = indexedDB.open(name)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const request = db.transaction('snapshots', 'readonly').objectStore('snapshots').get(id)
      request.onsuccess = () => { db.close(); resolve(request.result) }
      request.onerror = () => { db.close(); reject(request.error) }
    }
  }), { name: cacheName, id: owner })
}

async function addExpense(page: Page, description: string, button: string) {
  await page.getByRole('button', { name: 'Tambah Catatan', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Tambah Catatan', exact: true })
  await dialog.getByLabel('Nominal dalam rupiah').fill('1000')
  await dialog.getByRole('radio', { name: 'Makan & Minum', exact: true }).check()
  await dialog.getByLabel('Keterangan').fill(description)
  await dialog.getByRole('button', { name: button, exact: true }).click()
  await expect(dialog).not.toBeVisible()
}

test('cached data remains readable after offline navigation and notes still queue then synchronize once', async ({ page, context }) => {
  await seed(page); await signInFinance(page)
  expect((await cached(page)).data.notes[0].description).toBe('Catatan pribadi akun A')
  // Dev routes load on demand; the production PWA precaches the route bundles.
  await page.getByRole('button', { name: 'Riwayat', exact: true }).click()
  await expect(page.locator('.history-page')).toBeVisible()
  await page.getByRole('button', { name: 'Beranda', exact: true }).click()
  await expect(page.locator('.home-content')).toBeVisible()
  const original = await page.locator('.summary-card__value').allTextContents()
  let writes = 0
  page.on('request', request => { if (request.url().endsWith('/rpc/replace_finance_snapshot')) writes++ })
  await context.setOffline(true)
  await expect(page.locator('.offline-snapshot-notice')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByRole('button', { name: 'Riwayat', exact: true }).click()
  await expect(page.locator('.history-page')).toContainText('Catatan pribadi akun A')
  await page.getByRole('button', { name: 'Beranda', exact: true }).click()
  await addExpense(page, 'Antrean saat memakai cache', 'Simpan ke Antrean')
  await expect(page.getByRole('region', { name: /Catatan belum tersinkron/ })).toContainText('Antrean saat memakai cache')
  expect(await page.locator('.summary-card__value').allTextContents()).toEqual(original)
  expect(writes).toBe(0)
  await context.setOffline(false)
  await expect(page.getByRole('region', { name: /Catatan belum tersinkron/ })).not.toBeVisible({ timeout: 15000 })
  await expect(page.locator('.offline-snapshot-notice')).not.toBeVisible()
  await expect.poll(() => writes).toBe(1)
  expect((await cached(page)).data.notes).toHaveLength(2)
})

test('fallback hides cached data on logout and never shows the previous account after switching', async ({ page, context }) => {
  await seed(page); await signInFinance(page); await cached(page)
  const fallback = await context.newPage()
  await fallback.goto('/offline.html')
  await expect(fallback.locator('#recent-notes')).toContainText('Catatan pribadi akun A')
  await page.locator('.desktop-sidebar__brand').getByRole('button', { name: 'Edit profil', exact: true }).click()
  const profile = page.getByRole('dialog', { name: 'Edit profil', exact: true })
  await profile.getByRole('button', { name: 'Keluar Akun', exact: true }).click()
  await profile.getByRole('button', { name: 'Ya, Keluar Akun', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(fallback.locator('#recent-notes')).toBeEmpty()
  await expect(fallback.locator('#cache-status')).toContainText('Belum ada salinan')
  const other = '00000000-0000-4000-8000-000000000999'
  await signInFinance(page, other); await cached(page, other)
  await fallback.reload()
  await expect(fallback.locator('#cache-status')).toContainText('Terakhir diperbarui')
  await expect(fallback.locator('#recent-notes')).not.toContainText('Catatan pribadi akun A')
  await fallback.close()
})

test('an older database without its object store is repaired before caching snapshots', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(name => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open(name, 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => { open.result.close(); resolve() }
  }), cacheName)
  await seed(page); await signInFinance(page)
  expect((await cached(page)).owner).toBe(financeOwner)
})

test('cache storage failure does not cancel cloud saves or the existing offline queue', async ({ page, context }) => {
  await page.addInitScript(name => {
    const open = IDBFactory.prototype.open
    IDBFactory.prototype.open = function(database, version) {
      if (database === name) throw new DOMException('Cache blocked', 'SecurityError')
      return version === undefined ? open.call(this, database) : open.call(this, database, version)
    }
  }, cacheName)
  await seed(page); await signInFinance(page)
  await addExpense(page, 'Simpan cloud tanpa cache', 'Simpan Catatan')
  await expect(page.locator('.saved-note').filter({ hasText: 'Simpan cloud tanpa cache' })).toBeVisible()
  await context.setOffline(true)
  await expect(page.locator('.offline-snapshot-notice')).toBeVisible()
  await addExpense(page, 'Antrean tanpa cache', 'Simpan ke Antrean')
  await expect(page.getByRole('region', { name: /Catatan belum tersinkron/ })).toContainText('Antrean tanpa cache')
})
