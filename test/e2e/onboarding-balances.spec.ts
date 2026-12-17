import { expect, test } from './auth-fixture'
import { signInFinance } from './finance-session-fixture'

test('onboarding requires an explicit cash balance and accepts zero', async ({ page }) => {
  await signInFinance(page)
  await page.goto('/onboarding')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByRole('textbox', { name: 'Siapa nama panggilanmu?', exact: true }).fill('Rani')
  await page.getByText('Semua di atas', { exact: true }).click()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=2/)
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  const cash = page.getByRole('textbox', { name: 'Saldo awal Tunai', exact: true })
  await expect(page.locator('#cash-balance-error')).toContainText('Masukkan saldo awal Tunai')
  await expect(cash).toBeFocused()
  await cash.fill('1000000000000')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=2/)
  await expect(cash).toHaveAttribute('aria-invalid', 'true')
  await cash.fill('0')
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

test('onboarding saves opening balances in their respective wallets', async ({ page }) => {
  await signInFinance(page)
  await page.goto('/onboarding')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByRole('textbox', { name: 'Siapa nama panggilanmu?', exact: true }).fill('Rani')
  await page.getByText('Semua di atas', { exact: true }).click()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await page.getByRole('textbox', { name: 'Saldo awal Tunai', exact: true }).fill('250000')
  const bank = page.getByRole('textbox', { name: 'Saldo awal Bank', exact: true })
  await bank.fill('1000000000000')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(bank).toBeFocused()
  await bank.fill('500000')
  await page.getByRole('textbox', { name: 'Saldo awal E-Wallet', exact: true }).fill('100000')
  await page.getByRole('checkbox', { name: 'Aktifkan dompet E-Wallet' }).uncheck()
  await expect(page.getByRole('textbox', { name: 'Saldo awal E-Wallet', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/step=3/)
  const saved = page.waitForRequest(request => request.url().endsWith('/rpc/replace_finance_snapshot'))
  await page.getByRole('button', { name: 'Mulai Sekarang', exact: true }).click()
  const { payload } = (await saved).postDataJSON()
  expect(payload.wallets).toEqual(expect.arrayContaining([
    expect.objectContaining({ code: 'cash', opening_balance: 250000, active: true }),
    expect.objectContaining({ code: 'bank', opening_balance: 500000, active: true }),
    expect.objectContaining({ code: 'ewallet', opening_balance: 0, active: false }),
    expect.objectContaining({ code: 'savings', opening_balance: 0, active: false }),
  ]))
  expect(payload.profile.onboarding_balance).toBe(750000)
  expect(payload.transactions).toEqual([])
  await expect(page.locator('.summary-card__value').first()).toHaveText(/750\.000/)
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
