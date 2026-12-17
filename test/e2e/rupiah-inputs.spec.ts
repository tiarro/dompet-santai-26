import { expect, test, type Page } from './auth-fixture'
import type { Locator } from '@playwright/test'
import { financeOwner, signInFinance } from './finance-session-fixture'

async function paste(input: Locator, text: string) {
  await input.evaluate((element: HTMLInputElement, text) => {
    element.setSelectionRange(0, element.value.length)
    const clipboardData = new DataTransfer()
    clipboardData.setData('text/plain', text)
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }))
  }, text)
}

async function checkRupiah(input: Locator) {
  await expect(input).toHaveAttribute('type', 'text')
  await expect(input).toHaveAttribute('inputmode', 'numeric')
  await expect(input.locator('..').getByText('Rp', { exact: true })).toBeVisible()
  await input.fill('')
  await input.pressSequentially('12abc34')
  await expect(input).toHaveValue('1.234')
  for (const invalid of ['abc123', '-150000', '+150000', '1e6', '1.50', 'Rp 1.500,50', '$500']) {
    await paste(input, invalid)
    await expect(input).toHaveValue('1.234')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  }
  // Exercise non-cancellable input, used by some keyboards/autofill implementations.
  await input.evaluate((element: HTMLInputElement) => {
    element.value = '12abc34'
    element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'abc' }))
  })
  await expect(input).toHaveValue('1.234')
  for (const raw of ['1.50', '1e6', '-1234']) {
    await input.evaluate((element: HTMLInputElement, raw) => {
      element.value = raw
      element.dispatchEvent(new Event('input', { bubbles: true }))
    }, raw)
    await expect(input).toHaveValue('1.234')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
  }
  await input.fill('150.000')
  await expect(input).toHaveValue('150.000')
  await paste(input, 'Rp\u00a0150.000,00')
  await expect(input).toHaveValue('150.000')
  await expect(input).toHaveAttribute('aria-invalid', 'false')
}

async function navigate(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
}

for (const width of [1440, 390]) {
  test(`rupiah fields across history, settings, budgets and bills at ${width}px`, async ({ page }) => {
    test.setTimeout(90000)
    await page.setViewportSize({ width, height: 900 })
    await signInFinance(page)
    await navigate(page, 'Riwayat')
    if (width === 390) await page.locator('.filter-toggle').click()
    for (const id of ['history-min-amount', 'history-max-amount']) {
      const input = page.locator('#' + id)
      await checkRupiah(input)
      await input.fill('0')
      await expect(input).toHaveValue('0')
      await input.fill('')
      await expect(input).toHaveValue('')
    }
    if (width === 390) {
      await page.getByRole('dialog', { name: 'Filter transaksi', exact: true })
        .getByRole('button', { name: 'Tutup filter transaksi', exact: true }).click()
    }
    await navigate(page, 'Pengaturan')
    await page.getByRole('tab', { name: /^Dompet/ }).click()
    for (const wallet of ['Tunai', 'Bank', 'E-Wallet']) {
      const input = page.getByLabel('Saldo awal ' + wallet + ' (Rp)', { exact: true })
      await checkRupiah(input)
    }
    const saved = page.waitForRequest(request => request.url().endsWith('/rpc/replace_finance_snapshot'))
    await page.getByRole('button', { name: 'Simpan perubahan', exact: true }).click()
    const payload = (await saved).postDataJSON().payload
    expect(payload.wallets.filter((wallet: any) => ['cash', 'bank', 'ewallet'].includes(wallet.code)).every((wallet: any) => wallet.opening_balance === 150000)).toBe(true)
    await expect(page.getByText('Saldo awal dan pilihan dompet berhasil diperbarui.')).toBeVisible()
    await navigate(page, 'Anggaran')
    await page.getByRole('button', { name: 'Buat Anggaran', exact: true }).click()
    let dialog = page.getByRole('dialog', { name: 'Buat Anggaran', exact: true })
    await dialog.getByLabel('Kategori', { exact: true }).selectOption('food')
    const limit = dialog.getByLabel('Batas anggaran (Rp)', { exact: true })
    await checkRupiah(limit)
    await paste(limit, '1e6')
    const save = dialog.getByRole('button', { name: 'Simpan Anggaran', exact: true })
    await save.click()
    await expect(dialog).toBeVisible()
    await paste(limit, '150000')
    await save.click()
    await expect(dialog).not.toBeVisible()
    await navigate(page, 'Beranda')
    await page.getByRole('button', { name: 'Tambah tagihan', exact: true }).click()
    dialog = page.getByRole('dialog', { name: 'Tambah tagihan', exact: true })
    await dialog.getByLabel('Nama tagihan').fill('Internet')
    const amount = dialog.getByLabel('Nominal (Rp)', { exact: true })
    await checkRupiah(amount)
    await amount.fill('0')
    await expect(amount).toHaveAttribute('aria-invalid', 'true')
    await amount.fill('150000')
    await paste(amount, '1e6')
    let writes = 0
    await page.route('**/rest/v1/bill_reminders*', async route => {
      if (route.request().method() === 'POST') {
        writes++
        expect(route.request().postDataJSON().amount).toBe(150000)
        await route.fulfill({ json: [{ id: 'currency-bill' }] })
      } else await route.fulfill({ json: [] })
    })
    await dialog.getByRole('button', { name: 'Simpan tagihan', exact: true }).click()
    expect(writes).toBe(0)
    await paste(amount, '150000')
    await dialog.getByRole('button', { name: 'Simpan tagihan', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    expect(writes).toBe(1)
  })

  test(`rupiah targets, deposits, withdrawals and inline budgets at ${width}px`, async ({ page }) => {
    test.setTimeout(90000)
    await page.setViewportSize({ width, height: 900 })
    await signInFinance(page)
    await navigate(page, 'Tabungan')
    await page.getByRole('button', { name: 'Buat Target', exact: true }).click()
    let dialog = page.getByRole('dialog', { name: 'Buat Target', exact: true })
    const close = dialog.getByRole('button', { name: 'Tutup form tabungan', exact: true })
    const cancel = dialog.getByRole('button', { name: 'Batal', exact: true })
    const save = dialog.getByRole('button', { name: 'Simpan Target', exact: true })
    await expect(close).toHaveCSS('height', '44px')
    await expect(dialog.locator('.form-editor__fields')).toHaveCSS('overflow-y', 'auto')
    await expect(dialog.getByLabel('Nama target')).toHaveCSS('font-size', '13px')
    await expect(dialog.getByLabel('Nominal target (Rp)', { exact: true })).toHaveCSS('font-size', '13px')
    await expect(save).toBeInViewport({ ratio: 1 })
    const [cancelBox, saveBox] = await Promise.all([cancel.boundingBox(), save.boundingBox()])
    expect(Math.abs(cancelBox!.width - saveBox!.width)).toBeLessThan(1)
    await dialog.getByLabel('Nama target').fill('Draf target')
    await close.click()
    await expect(dialog.getByRole('button', { name: 'Lanjut mengisi' })).toBeFocused()
    await dialog.getByRole('button', { name: 'Buang isian' }).click()
    await expect(dialog).not.toBeVisible()
    await page.getByRole('button', { name: 'Buat Target', exact: true }).click()
    await expect(dialog.getByLabel('Nama target')).toHaveValue('')
    await dialog.getByLabel('Nama target').fill('Dana Darurat')
    await checkRupiah(dialog.getByLabel('Nominal target (Rp)', { exact: true }))
    await dialog.getByRole('button', { name: 'Simpan Target', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    await page.getByRole('button', { name: 'Lihat target Dana Darurat', exact: true }).click()
    await page.locator('.goal-detail').getByRole('button', { name: 'Tambah Tabungan', exact: true }).click()
    dialog = page.getByRole('dialog', { name: 'Tambah Tabungan', exact: true })
    await checkRupiah(dialog.getByLabel('Nominal transfer (Rp)', { exact: true }))
    await dialog.getByRole('button', { name: 'Simpan Setoran', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    await page.locator('.goal-detail').getByRole('button', { name: 'Tarik Dana', exact: true }).click()
    dialog = page.getByRole('dialog', { name: 'Tarik Dana', exact: true })
    await checkRupiah(dialog.getByLabel('Nominal transfer (Rp)', { exact: true }))
    await dialog.getByRole('button', { name: 'Lanjut Penarikan', exact: true }).click()
    await dialog.getByRole('button', { name: 'Konfirmasi Penarikan', exact: true }).click()
    await expect(dialog).not.toBeVisible()
    const movements = await page.evaluate(owner => JSON.parse(localStorage.getItem('dompet-santai-savings-v1:' + owner)!).movements, financeOwner)
    expect(movements.map((item: any) => [item.direction, item.amount])).toEqual([['deposit', 150000], ['withdraw', 150000]])
    await page.getByRole('button', { name: 'Tambah Catatan', exact: true }).click()
    dialog = page.getByRole('dialog', { name: 'Tambah Catatan', exact: true })
    await dialog.getByRole('radio', { name: 'Makan & Minum', exact: true }).check()
    await dialog.getByRole('button', { name: 'Buat Anggaran', exact: true }).click()
    await checkRupiah(dialog.locator('#note-budget-limit'))
    await dialog.locator('#note-budget-limit').press('Enter')
    await expect(dialog.locator('#note-budget-limit')).toHaveCount(0)
    await checkRupiah(dialog.getByLabel('Nominal dalam rupiah', { exact: true }))
  })

  test(`rupiah opening balance onboarding at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await signInFinance(page)
    await page.goto('/onboarding')
    await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
    await page.addStyleTag({ content: '#nuxt-devtools-container { display:none !important }' })
    await page.getByRole('textbox', { name: 'Siapa nama panggilanmu?', exact: true }).fill('Rani')
    await page.getByText('Semua di atas', { exact: true }).click()
    await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
    await expect(page).toHaveURL(/step=2/)
    const input = page.locator('#onboarding-balance-cash')
    await checkRupiah(input)
    await paste(input, '-500')
    await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
    await expect(page).toHaveURL(/step=2/)
    await input.fill('0')
    await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
    await expect(page).toHaveURL(/step=3/)
  })
}
