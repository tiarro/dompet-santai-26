import { expect, test, type Page } from './auth-fixture'

const email = 'new-account@example.com'
const password = 'test-password-123'
const username = 'Pengguna Baru'

async function mockNewAccount(page: Page, requireConfirmation = false) {
  const id = '00000000-0000-4000-8000-000000000124'
  const user = { id, aud: 'authenticated', role: 'authenticated', email,
    app_metadata: { provider: 'email' }, user_metadata: { username }, created_at: '2026-01-01T00:00:00Z' }
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token = [encode({ alg: 'HS256', typ: 'JWT' }), encode({
    sub: id, aud: user.aud, role: user.role, email, user_metadata: user.user_metadata,
    exp: Math.floor(Date.now() / 1000) + 3600,
  }), encode('test-signature')].join('.')
  const session = { access_token: token, refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600, user }
  const state = { redirectTo: '', exchanges: 0, saves: 0, profileUnavailable: false }
  let profile: { username: string; onboarding_goal: string; onboarding_completed_at: string } | null = null
  const snapshot = { settings: {}, wallets: [], categories: [], transactions: [], budgets: [], goals: [], movements: [], _meta: { fingerprint: 'test' } }

  await page.route('**/auth/v1/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/signup')) {
      expect(route.request().postDataJSON()).toMatchObject({ email, data: { username } })
      state.redirectTo = url.searchParams.get('redirect_to') || ''
      await route.fulfill({ json: requireConfirmation ? user : session })
    } else if (url.pathname.endsWith('/token')) {
      if (url.searchParams.get('grant_type') === 'pkce') {
        expect(route.request().postDataJSON().code_verifier).toBeTruthy()
        state.exchanges++
      }
      await route.fulfill({ json: session })
    } else if (url.pathname.endsWith('/user')) {
      await route.fulfill({ json: user })
    } else await route.fulfill({ status: 400, json: { message: 'Unexpected auth request' } })
  })
  await page.route('**/rest/v1/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname.endsWith('/profiles')) {
      expect(request.method()).toBe('GET')
      expect(url.searchParams.get('id')).toBe('eq.' + id)
      await route.fulfill(state.profileUnavailable
        ? { status: 403, json: { message: 'Profile unavailable' } }
        : { json: profile ? [profile] : [] })
    } else if (url.pathname.endsWith('/get_finance_snapshot')) {
      await route.fulfill({ json: { ...snapshot, profile } })
    } else if (url.pathname.endsWith('/replace_finance_snapshot')) {
      const { payload } = request.postDataJSON()
      expect(payload.profile.onboarding_completed).toBe(true)
      profile = { ...payload.profile, onboarding_completed_at: '2026-12-14T00:00:00Z' }
      state.saves++
      await route.fulfill({ json: { ...snapshot, ...payload, profile, _meta: snapshot._meta } })
    } else if (request.method() === 'GET') {
      await route.fulfill({ json: [] })
    } else throw new Error('Unexpected database write: ' + url.pathname)
  })
  await page.route('**/api/profile/photo', route => route.fulfill({ status: 404, json: { message: 'No photo' } }))
  return state
}

async function submitAuth(page: Page, entry: 'login' | 'register') {
  await page.goto('/' + entry)
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  if (entry === 'register') await page.locator('#username').fill(username)
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: entry === 'register' ? 'Daftar' : 'Masuk', exact: true }).click()
}

test('registration and later logins open onboarding until it is saved', async ({ page, context }) => {
  test.setTimeout(60_000)
  const state = await mockNewAccount(page)
  await submitAuth(page, 'register')
  await expect(page).toHaveURL(/\/onboarding$/)
  await expect(page.locator('#onboarding-nickname')).toHaveValue(username)
  await page.getByText('Semua di atas', { exact: true }).click()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await expect(page).toHaveURL(/\/onboarding\?step=2$/)
  expect(state.saves).toBe(0)

  await context.clearCookies()
  await submitAuth(page, 'login')
  await expect(page).toHaveURL(/\/onboarding$/)
  await expect(page.locator('#onboarding-nickname')).toHaveValue(username)
  await page.getByText('Semua di atas', { exact: true }).click()
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await page.getByRole('textbox', { name: 'Saldo awal Tunai', exact: true }).fill('0')
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click()
  await page.getByRole('button', { name: 'Mulai Sekarang', exact: true }).click()
  await expect(page).toHaveURL('http://localhost:3000/')

  await context.clearCookies()
  await submitAuth(page, 'login')
  await expect(page).toHaveURL('http://localhost:3000/')
  expect(state.saves).toBe(1)
})

test('registration waits for email confirmation when there is no session', async ({ page }) => {
  const state = await mockNewAccount(page, true)
  await submitAuth(page, 'register')
  await expect(page.locator('form').getByRole('status')).toContainText('Cek email Anda')
  await expect(page).toHaveURL(/\/register$/)
  const callback = new URL(state.redirectTo)
  expect(callback.pathname).toBe('/onboarding')
  callback.searchParams.set('code', 'test-confirmation-code')
  await page.goto(callback.href)
  await expect(page).toHaveURL(/\/onboarding$/)
  await expect(page.locator('#onboarding-nickname')).toHaveValue(username)
  expect(state.exchanges).toBe(1)
  expect(state.saves).toBe(0)
})

test('sign-in asks to retry when the onboarding status cannot be read', async ({ page }) => {
  const state = await mockNewAccount(page)
  state.profileUnavailable = true
  await submitAuth(page, 'login')
  await expect(page.getByRole('alert')).toContainText('Status akun belum bisa dimuat')
  await expect(page).toHaveURL(/\/login$/)
  expect(state.saves).toBe(0)
})
