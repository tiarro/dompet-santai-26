import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from './auth-fixture'
import { financeOwner, signInFinance } from './finance-session-fixture'
import type { MoneyNote } from '../../app/utils/notes'

const base: MoneyNote = { id: 'base', type: 'expense', category: 'food', account: 'cash', date: '2026-01-15', amount: 50000, description: 'Makan, "bersama" keluarga', createdAt: '2026-01-15T12:00:00Z' }
const transactions: MoneyNote[] = [
  { ...base, id: 'aug-income', type: 'income', category: 'salary', account: 'bank', date: '2025-08-01', amount: 100000 },
  { ...base, id: 'aug-expense', account: 'bank', date: '2025-08-02', amount: 25000 },
  { ...base, id: 'jan-income', type: 'income', category: 'salary', date: '2026-01-12', amount: 200000 },
  base,
  { ...base, id: 'too-old', date: '2025-07-31', amount: 900000 },
  { ...base, id: 'future', date: '2026-01-16', amount: 800000 },
]

async function seed(page: Page, notes: MoneyNote[]) {
  await page.clock.setFixedTime(new Date('2026-01-15T12:00:00'))
  await page.addInitScript(({ owner, notes }) => {
    localStorage.setItem('dompet-santai-notes-v1:' + owner, JSON.stringify(notes))
    localStorage.setItem('dompet-santai-settings-v1:' + owner, JSON.stringify({ version: 1, revision: 0, openingBalances: { cash: 1000000, bank: 1000000, ewallet: 0, savings: 0 }, activeAccounts: ['cash', 'bank'], theme: 'dark', reminders: { notes: false, time: '20:00', savings: false } }))
  }, { owner: financeOwner, notes })
}

async function download(page: Page) {
  const button = page.getByRole('button', { name: 'Unduh CSV', exact: true })
  await expect(button.locator('.banner-download-icon[aria-hidden="true"]')).toBeVisible()
  const downloaded = page.waitForEvent('download')
  await button.click()
  const file = await downloaded
  return { name: file.suggestedFilename(), csv: await readFile((await file.path())!, 'utf8') }
}

test('CSV exports only the matching period, query, type, account, and category without financial writes', async ({ page }) => {
  await seed(page, transactions); await signInFinance(page)
  let writes = 0
  page.on('request', request => { if (request.url().endsWith('/rpc/replace_finance_snapshot')) writes++ })
  await page.getByRole('button', { name: 'Riwayat', exact: true }).click()
  await page.getByLabel('Periode riwayat', { exact: true }).selectOption('all')
  await page.getByLabel('Cari transaksi', { exact: true }).fill('Makan')
  await page.getByLabel('Jenis transaksi', { exact: true }).selectOption('expense')
  await page.getByLabel('Dompet', { exact: true }).selectOption('cash')
  await page.getByLabel('Kategori transaksi', { exact: true }).selectOption('expense:food')
  // The older cash transaction still matches "all"; narrow to January explicitly.
  await page.getByLabel('Periode riwayat', { exact: true }).selectOption('this-month')
  await expect(page.locator('.history-row')).toHaveCount(1)
  const result = await download(page)
  expect(result.name).toBe('laporan-transaksi-2026-01-01-2026-01-15.csv')
  expect(result.csv.split('\r\n')).toHaveLength(2)
  expect(result.csv).toContain('"50000","Makan, ""bersama"" keluarga"')
  expect(result.csv).not.toContain('"800000"')
  expect(writes).toBe(0)
})

test('all-date CSV is named explicitly and includes transactions outside the rendered list', async ({ page }) => {
  const notes = Array.from({ length: 60 }, (_, index) => ({ ...base, id: 'row-' + index, amount: 1000, description: 'Baris ekspor ' + (index + 1) }))
  await seed(page, notes); await signInFinance(page)
  await page.getByRole('button', { name: 'Riwayat', exact: true }).click()
  await page.getByLabel('Periode riwayat').selectOption('all')
  await expect(page.getByRole('navigation', { name: 'Halaman transaksi' }).getByRole('status')).toHaveText('1–20 dari 60')
  expect(await page.locator('.history-row').count()).toBeLessThan(25)
  const { name, csv } = await download(page)
  expect(name).toBe('laporan-transaksi-semua-tanggal.csv')
  expect(csv.split('\r\n')).toHaveLength(61)
  expect(csv).toContain('Baris ekspor 60')
})

test('six-month chart crosses years, excludes older/future transactions, and fits phone/tablet/desktop', async ({ page }) => {
  await seed(page, transactions); await signInFinance(page)
  const chart = page.getByRole('region', { name: 'Ringkasan 6 Bulan', exact: true })
  await expect(chart).toBeVisible()
  await expect(chart.locator('tbody tr')).toHaveCount(6)
  const rows = chart.locator('tbody tr')
  await expect(rows.first()).toContainText('2025')
  await expect(rows.first()).toContainText('100.000')
  await expect(rows.first()).toContainText('25.000')
  await expect(rows.last()).toContainText('2026')
  await expect(rows.last()).toContainText('200.000')
  await expect(rows.last()).toContainText('50.000')
  await expect(chart.locator('table')).not.toContainText('800.000')
  await expect(chart.locator('table')).not.toContainText('900.000')
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await chart.scrollIntoViewIfNeeded()
    expect(await chart.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const income = await chart.locator('.chart-bar--income').last().boundingBox()
    expect(income!.height).toBeGreaterThan(0)
  }
})

test('empty chart shows six zero months and explains how to start recording', async ({ page }) => {
  await seed(page, []); await signInFinance(page)
  const chart = page.getByRole('region', { name: 'Ringkasan 6 Bulan', exact: true })
  await expect(chart).toContainText('Grafik akan terisi')
  await expect(chart.locator('tbody tr')).toHaveCount(6)
  expect(await chart.locator('.chart-bar').evaluateAll(bars => bars.every(bar => (bar as HTMLElement).style.height === '0%'))).toBe(true)
})
