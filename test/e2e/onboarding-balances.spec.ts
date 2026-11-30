import { expect, test } from './auth-fixture'
import { signInFinance } from './finance-session-fixture'

test('onboarding requires an explicit opening balance and saves zero without example funds', async ({ page }) => {
  await signInFinance(page)
  await page.goto('/onboarding')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByRole('textbox', { name: 'Siapa nama panggilanmu?', exact: true }).fill('Rani')
  await page.getByText('Semua di atas', { exact: true }).click()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=2/)
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page.locator('#balance-error')).toContainText('Masukkan saldo awal')
  await page.getByRole('textbox', { name: 'Berapa saldo awal yang ingin dicatat?', exact: true }).fill('1000000000000')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=2/)
  await expect(page.locator('#balance-error')).toBeVisible()
  await page.getByRole('textbox', { name: 'Berapa saldo awal yang ingin dicatat?', exact: true }).fill('0')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=3/)
  const saved = page.waitForRequest(request => request.url().endsWith('/rpc/replace_finance_snapshot'))
  await page.getByRole('button', { name: 'Mulai Sekarang', exact: true }).click()
  const payload = (await saved).postDataJSON().payload
  expect(payload.wallets.every((wallet: { opening_balance: number }) => wallet.opening_balance === 0)).toBe(true)
  expect(payload.profile.onboarding_balance).toBe(0)
  await expect(page.getByTestId('page-title')).toBeVisible()
  await expect(page.locator('.summary-card__value').first()).toHaveText('Rp 0')
})

test('a direct or reloaded completion page cannot silently save an empty onboarding draft', async ({ page }) => {
  await signInFinance(page)
  let writes = 0
  page.on('request', request => { if (request.url().endsWith('/rpc/replace_finance_snapshot')) writes++ })
  await page.goto('/onboarding?step=3')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByRole('button', { name: 'Mulai Sekarang', exact: true }).click()
  await expect(page).toHaveURL(/\/onboarding$/)
  await expect(page.getByRole('textbox', { name: 'Siapa nama panggilanmu?', exact: true })).toBeVisible()
  expect(writes).toBe(0)
})
