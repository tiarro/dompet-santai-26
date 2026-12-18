import { expect, test } from './auth-fixture'
import { signInFinance } from './finance-session-fixture'
import type { AssistantRequest } from '../../shared/types/assistant'

test('assistant opens on phone and desktop, runs all eight topics, and keeps the form after an API error', async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await signInFinance(page)
  await page.route('**/api/assistant/telegram/link', route => route.fulfill({ json: { status: 'unavailable' } }))
  const actions: (AssistantRequest['action'])[] = []
  let fail = false
  await page.route('**/api/assistant/ask', async route => {
    const request = route.request()
    const data = request.postDataJSON() as AssistantRequest
    expect(request.headers().authorization).toMatch(/^Bearer /)
    actions.push(data.action)
    if (fail) return route.fulfill({ status: 503, json: { message: 'Test failure' } })
    return route.fulfill({ json: { title: data.action || 'Hasil pertanyaan', detail: data.question, metrics: [{ label: 'Total', value: 'Rp 85.000' }], source: { label: 'Buka Riwayat', path: '/riwayat' } } })
  })
  const mobileNav = page.getByRole('navigation', { name: 'Navigasi utama', exact: true })
  const quickActions = page.locator('.mobile-quick-actions')
  const mobileTrigger = quickActions.getByRole('button', { name: 'Asisten', exact: true })
  const addNote = quickActions.getByRole('button', { name: 'Tambah Catatan', exact: true })
  await expect(mobileNav.getByRole('button', { name: 'Asisten', exact: true })).toHaveCount(0)
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 })
    const [noteBox, assistantBox, navBox] = await Promise.all([addNote.boundingBox(), mobileTrigger.boundingBox(), mobileNav.boundingBox()])
    expect(noteBox!.y).toBeGreaterThan(assistantBox!.y + assistantBox!.height)
    expect(assistantBox!.x + assistantBox!.width).toBeCloseTo(noteBox!.x + noteBox!.width, 0)
    expect(noteBox!.y + noteBox!.height).toBeLessThan(navBox!.y)
    expect(noteBox!.width).toBeCloseTo(assistantBox!.width, 0)
    expect(noteBox!.height).toBeCloseTo(assistantBox!.height, 0)
  }
  await expect(quickActions.getByRole('tooltip')).toBeHidden()
  await addNote.hover()
  await expect(quickActions.getByRole('tooltip')).toHaveText('Tambah Catatan')
  await mobileTrigger.hover()
  await expect(quickActions.getByRole('tooltip')).toHaveText('Asisten')
  await expect(quickActions.getByRole('tooltip')).toBeVisible()
  await mobileTrigger.click()
  const dialog = page.getByRole('dialog', { name: 'Asisten Dompet Santai' })
  const log = dialog.getByRole('log')
  const labels = ['Ringkasan', 'Perbandingan', 'Terbesar', 'Cari transaksi', 'Saldo dompet', 'Anggaran', 'Tagihan', 'Target tabungan']
  for (const [index, label] of labels.entries()) {
    await dialog.getByRole('button', { name: label, exact: true }).click()
    await expect(log.locator('article')).toHaveCount(index + 1)
    if (index === 0) await dialog.getByText('Contoh pertanyaan', { exact: true }).click()
  }
  expect(actions).toEqual(['summary', 'compare', 'largest', 'search', 'wallets', 'budget', 'bills', 'savings'])
  const question = dialog.getByLabel('Pertanyaanmu')
  await expect(question).toHaveCSS('font-size', '13px')
  await question.fill('Kemarin bayar apa Rp85.000?')
  await page.setViewportSize({ width: 320, height: 550 })
  const askButton = dialog.getByRole('button', { name: 'Tanya', exact: true })
  await expect(askButton).toBeInViewport()
  const sendIcon = askButton.locator('.material-symbols-outlined')
  await expect(sendIcon).toBeVisible()
  await expect(sendIcon).toHaveText('send')
  fail = true
  await askButton.click()
  await expect(dialog.getByRole('alert')).toContainText('Coba lagi')
  await expect(question).toHaveValue('Kemarin bayar apa Rp85.000?')
  fail = false
  await question.press('Enter')
  await expect(log.getByRole('heading', { name: 'Hasil pertanyaan' })).toBeVisible()
  await expect(question).toHaveValue('')
  await dialog.getByRole('button', { name: 'Tutup Asisten' }).click()
  await expect(dialog).toBeHidden()
  await expect(mobileTrigger).toBeFocused()
  await addNote.click()
  const noteDialog = page.getByRole('dialog', { name: 'Tambah Catatan', exact: true })
  await expect(noteDialog).toBeVisible()
  await noteDialog.getByRole('button', { name: 'Tutup tambah catatan' }).click()
  await expect(noteDialog).toBeHidden()
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(quickActions).toBeHidden()
  const sidebar = page.getByRole('complementary', { name: 'Navigasi desktop' })
  const desktopTrigger = sidebar.getByRole('button', { name: 'Asisten', exact: true })
  await expect(page.locator('.desktop-header .assistant-nav-icon')).toHaveCount(0)
  await expect(desktopTrigger).toHaveAttribute('aria-haspopup', 'dialog')
  await expect(sidebar.getByRole('button', { name: 'Beranda', exact: true })).toHaveAttribute('aria-current', 'page')
  await desktopTrigger.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('link', { name: 'Buka Riwayat' }).last().click()
  await expect(page).toHaveURL(/\/riwayat$/)
})

test('assistant Telegram linking requires browser confirmation and can be disconnected', async ({ page }) => {
  await signInFinance(page)
  let status = 'unlinked'
  await page.route('**/api/assistant/telegram/link', async route => {
    const request = route.request()
    expect(request.headers().authorization).toMatch(/^Bearer /)
    if (request.method() === 'DELETE') {
      status = 'unlinked'
      return route.fulfill({ json: { status } })
    }
    if (request.method() === 'POST' && request.postDataJSON().action === 'start') {
      status = 'confirm'
      return route.fulfill({ json: { url: 'https://t.me/DompetDemoBot?start=ds_demo' } })
    }
    if (request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({ action: 'confirm', telegramId: '123' })
      status = 'linked'
      return route.fulfill({ json: { status, url: 'https://t.me/DompetDemoBot' } })
    }
    return route.fulfill({ json: { status, telegramId: '123', account: '@test' } })
  })
  const assistantButton = page.getByRole('button', { name: 'Asisten', exact: true })
  await assistantButton.click()
  const dialog = page.getByRole('dialog', { name: 'Asisten Dompet Santai' })
  const telegramButton = dialog.getByRole('button', { name: 'Telegram', exact: true })
  await expect(telegramButton.locator('svg')).toBeVisible()
  await expect(telegramButton).toHaveAttribute('aria-expanded', 'true')
  const linkIcon = dialog.locator('.telegram-status .material-symbols-outlined').filter({ hasText: /^link$/ })
  await expect(linkIcon).toBeVisible()
  await telegramButton.click()
  await expect(telegramButton).toHaveAttribute('aria-expanded', 'false')
  await expect(linkIcon).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Tutup Asisten' }).click()
  await assistantButton.click()
  await expect(telegramButton).toHaveAttribute('aria-expanded', 'true')
  await expect(linkIcon).toBeVisible()
  await dialog.getByRole('button', { name: 'Buat tautan Telegram' }).click()
  await expect(dialog.getByRole('link', { name: 'Buka Telegram' })).toHaveAttribute('href', 'https://t.me/DompetDemoBot?start=ds_demo')
  await dialog.getByRole('button', { name: 'Periksa sambungan' }).click()
  await expect(dialog.getByText('@test', { exact: true })).toBeVisible()
  await expect(dialog.locator('.telegram-confirm-icon').filter({ hasText: 'shield_lock' })).toBeVisible()
  await expect(dialog.locator('.telegram-account-icon')).toBeVisible()
  await dialog.getByRole('button', { name: 'Konfirmasi sambungan' }).click()
  await expect(dialog.getByText('Akun Telegram terhubung.')).toBeVisible()
  const connectedIcon = dialog.locator('.telegram-connected .material-symbols-outlined')
  await expect(connectedIcon).toBeVisible()
  await expect(connectedIcon).toHaveText('check_circle')
  await dialog.getByRole('button', { name: 'Putuskan sambungan' }).click()
  await expect(dialog.getByRole('button', { name: 'Buat tautan Telegram' })).toBeVisible()
  await expect(connectedIcon).toHaveCount(0)
  await expect(linkIcon).toBeVisible()
})
