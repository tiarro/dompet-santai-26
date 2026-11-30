import { expect, type Page } from '@playwright/test'
import { mockFinanceApi } from './cloud-fixture'

export const financeOwner = '00000000-0000-4000-8000-000000000123'

export async function signInFinance(page: Page, owner = financeOwner) {
  await mockFinanceApi(page, owner)
  const user = { id: owner, aud: 'authenticated', role: 'authenticated', email: 'finance@example.com', app_metadata: {}, user_metadata: { username: 'Rani' }, created_at: '2026-01-01T00:00:00Z' }
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token = () => encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: owner, aud: 'authenticated', role: 'authenticated', email: user.email, user_metadata: user.user_metadata, exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000) }) + '.' + Buffer.from('test-signature').toString('base64url')
  await page.route('**/auth/v1/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/token')) await route.fulfill({ json: { access_token: token(), refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, user } })
    else if (path.endsWith('/user')) {
      if (route.request().method() === 'PUT') Object.assign(user.user_metadata, route.request().postDataJSON().data)
      await route.fulfill({ json: user })
    } else if (path.endsWith('/logout')) await route.fulfill({ status: 204 })
    else await route.fulfill({ status: 400, json: { message: 'Unexpected auth request' } })
  })
  await page.route('**/rest/v1/bill_reminders*', route => route.fulfill({ json: [] }))
  await page.route('**/api/profile/photo', route => route.fulfill({ status: 404, json: { message: 'No photo' } }))
  await page.route('http://localhost:3000/**', async route => {
    if (route.request().isNavigationRequest()) {
      const headers = { ...route.request().headers() }; delete headers.cookie
      await route.continue({ headers })
    } else await route.continue()
  })
  await page.goto('/login')
  await page.waitForFunction(() => (document.querySelector('#__nuxt') as any)?.__vue_app__?.$nuxt?.isHydrating === false)
  await page.getByLabel('Alamat email').fill(user.email)
  await page.getByLabel('Kata sandi', { exact: true }).fill('test-password-123')
  await page.getByRole('button', { name: 'Masuk ke Dompet Santai', exact: true }).click()
  await expect(page.getByTestId('page-title')).toHaveText('Dompet Santai', { timeout: 15000 })
  await page.addStyleTag({ content: '#nuxt-devtools-container { display:none !important }' })
}
