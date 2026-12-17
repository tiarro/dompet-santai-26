import { expect, test } from './auth-fixture'
import { mockFinanceApi } from './cloud-fixture'

test.use({ viewport: { width: 390, height: 844 } })

test('guest theme selection applies on login and registration and survives reload', async ({ page }) => {
  await page.goto('/login')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  const panel = page.locator('.login-panel')
  const theme = page.locator('html')
  const lightMode = page.getByRole('button', { name: 'Gunakan mode terang', exact: true })
  const darkMode = page.getByRole('button', { name: 'Gunakan mode gelap', exact: true })
  const email = page.getByLabel('Alamat email', { exact: true })

  await expect(panel).toHaveCSS('background-color', 'rgb(51, 38, 81)')
  await expect(page.getByRole('heading', { name: 'Dompet Santai' })).toHaveCSS('font-family', /^Georgia,/)
  await expect(panel.getByText('Kelola keuangan dengan tenang, mulai dari sini.', { exact: true })).toBeVisible()
  await expect(panel.locator('.brand-mark')).toHaveJSProperty('naturalWidth', 192)
  await email.fill('login@example.com')
  await lightMode.press('Space')
  await expect(theme).not.toHaveClass(/theme-dark/)
  await expect(panel).toHaveCSS('background-color', 'rgb(80, 69, 132)')
  await expect(email).toHaveValue('login@example.com')
  await expect(email).toHaveCSS('color', 'rgb(0, 0, 0)')
  const submit = page.locator('.submit-button')
  await expect(submit).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(submit.locator('.material-symbols-outlined')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await submit.hover()
  await expect(submit).toHaveCSS('color', 'rgb(0, 0, 0)')
  await expect(submit.locator('.material-symbols-outlined')).toHaveCSS('color', 'rgb(0, 0, 0)')

  await page.getByRole('link', { name: 'Daftar sekarang', exact: true }).click()
  await expect(page).toHaveURL(/\/register$/)
  await expect(darkMode).toBeVisible()
  await page.reload()
  await expect(panel).toHaveCSS('background-color', 'rgb(80, 69, 132)')
  await page.mouse.move(0, 0)
  await expect(submit).toHaveCSS('color', 'rgb(255, 255, 255)')
  await submit.hover()
  await expect(submit.locator('.material-symbols-outlined')).toHaveCSS('color', 'rgb(0, 0, 0)')
  await page.getByRole('textbox', { name: 'Username (nama panggilan santai)', exact: true }).fill('Rani')
  await darkMode.click()
  await expect(theme).toHaveClass(/theme-dark/)
  await expect(panel).toHaveCSS('background-color', 'rgb(51, 38, 81)')
  await expect(page.getByRole('textbox', { name: 'Username (nama panggilan santai)', exact: true })).toHaveValue('Rani')

  await page.getByRole('link', { name: 'Masuk sekarang', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.reload()
  await expect(lightMode).toBeVisible()
  await expect(panel).toHaveCSS('background-color', 'rgb(51, 38, 81)')
})

for (const outcome of ['success', 'invalid-password', 'verification-failed'] as const) {
  test(`mobile login with delayed session verification: ${outcome}`, async ({ page }) => {
    // HTTP LAN origins cannot use WebCrypto for local JWT verification.
    await page.addInitScript(() => { Reflect.deleteProperty(Crypto.prototype, 'subtle') })
    const id = '00000000-0000-4000-8000-000000000123'
    await mockFinanceApi(page, id)
    await page.route('**/rest/v1/bill_reminders*', route => route.fulfill({ json: [] }))
    const user = { id, aud: 'authenticated', role: 'authenticated', email: 'login@example.com', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const token = encode({ alg: 'ES256', kid: 'test-key', typ: 'JWT' }) + '.' + encode({
      sub: id, aud: 'authenticated', role: 'authenticated', email: user.email,
      exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000),
    }) + '.' + Buffer.from('test-signature').toString('base64url')
    await page.route('**/api/profile/photo', route => route.fulfill({ status: 404, json: { message: 'No photo' } }))
    let verificationCalls = 0
    await page.route('**/auth/v1/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/token')) {
        if (outcome === 'invalid-password') {
          await route.fulfill({ status: 400, json: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
        } else {
          await route.fulfill({ json: { access_token: token, refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600, user } })
        }
      } else if (path.endsWith('/user')) {
        verificationCalls++
        await new Promise(resolve => setTimeout(resolve, 1200))
        if (outcome === 'verification-failed') {
          await route.fulfill({ status: 401, json: { message: 'Invalid token' } })
        } else await route.fulfill({ json: user })
      } else await route.fulfill({ status: 400, json: { message: 'Unexpected auth request' } })
    })
    await page.goto('/login')
    await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
    expect(await page.evaluate(() => 'subtle' in crypto)).toBe(false)
    let darkLoginBackground = ''
    if (outcome === 'success') {
      await expect(page.locator('html')).toHaveClass(/theme-dark/)
      darkLoginBackground = await page.locator('.login-page').evaluate(element => getComputedStyle(element).backgroundImage)
      await page.evaluate(owner => localStorage.setItem('dompet-santai-settings-v1:' + owner, JSON.stringify({ theme: 'dark' })), id)
      await page.getByRole('button', { name: 'Gunakan mode terang', exact: true }).click()
      await expect(page.locator('html')).not.toHaveClass(/theme-dark/)
    }
    await page.getByLabel('Alamat email').fill(user.email)
    await page.getByLabel('Kata sandi', { exact: true }).fill('test-password-123')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()

    if (outcome === 'success') {
      await expect(page.getByTestId('page-title')).toHaveText('Dompet Santai')
      await expect(page).toHaveURL(/\/$/)
      expect(verificationCalls).toBeGreaterThan(0)
      await expect(page.getByRole('button', { name: 'Gunakan mode gelap', exact: true })).toBeVisible()
      await expect(page.locator('html')).not.toHaveClass(/theme-dark/)
      // The established session also supports navigation to another protected page.
      await page.addStyleTag({ content: '#nuxt-devtools-container { display:none !important }' })
      await page.getByRole('button', { name: 'Anggaran', exact: true }).click()
      await expect(page).toHaveURL(/\/anggaran$/)
      await expect(page.locator('.summary-metrics')).toBeVisible()
      await expect(page.locator('html')).not.toHaveClass(/theme-dark/)

      await page.getByRole('button', { name: 'Gunakan mode gelap', exact: true }).filter({ visible: true }).press('Space')
      await expect(page.locator('html')).toHaveClass(/theme-dark/)
      const [glow, , gradient] = darkLoginBackground.split(/, (?=(?:repeating-)?linear-gradient\()/)
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        await expect(page.locator('.dashboard-page')).toHaveCSS('background-image', `${glow}, ${gradient}`)
      }
    } else {
      await expect(page.getByRole('alert')).toContainText(outcome === 'invalid-password' ? 'Invalid login credentials' : 'Sesi login belum dapat diverifikasi')
      await expect(page).toHaveURL(/\/login$/)
      await expect(page.getByRole('button', { name: 'Masuk', exact: true })).toBeEnabled()
      await expect(page.getByTestId('page-title')).toHaveCount(0)
    }
  })
}
