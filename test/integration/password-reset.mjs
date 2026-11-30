// Real Auth recovery using a one-time token hash; email/PKCE transport is separate.
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { chromium, expect } from '@playwright/test'

process.loadEnvFile('.env')
const url = process.env.NUXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const key = process.env.NUXT_PUBLIC_SUPABASE_KEY || process.env.SUPABASE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY
const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, options)
const report = { checkedAt: new Date().toISOString(), recoveryPage: false, passwordChanged: false, localSessionCleared: false, oldPasswordRejected: false, newPasswordLogin: false, recoveryTransport: 'verified-token-hash', emailDelivery: 'not-tested', emailPkceCallback: 'not-tested', temporaryAccountRemoved: false }
let browser, page, userId, stage = 'initialize'
function check(error) { if (error) throw Object.assign(new Error('Live recovery verification failed'), { code: error.code, status: error.status }) }

try {
  stage = 'temporary account'
  const email = 'recovery-' + randomUUID() + '@example.invalid'
  const oldPassword = randomBytes(30).toString('base64url')
  const newPassword = randomBytes(30).toString('base64url')
  const created = await admin.auth.admin.createUser({ email, password: oldPassword, email_confirm: true })
  check(created.error); userId = created.data.user.id
  stage = 'generate recovery link'
  const redirectTo = 'http://localhost:3000/atur-ulang-kata-sandi'
  const generated = await admin.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo } })
  check(generated.error)
  const actionLink = generated.data.properties.action_link
  const action = new URL(actionLink)
  assert.equal(action.origin, new URL(url).origin)
  assert.equal(action.searchParams.get('redirect_to'), redirectTo)
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext()
  page = await context.newPage()
  report.authResponses = []
  page.on('response', response => {
    const parsed = new URL(response.url())
    if (parsed.origin === new URL(url).origin && parsed.pathname.startsWith('/auth/v1/')) report.authResponses.push({ path: parsed.pathname, status: response.status() })
  })
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }))
  await page.route('https://fonts.gstatic.com/**', route => route.abort())
  stage = 'exchange real one-time recovery token'
  const recovery = createClient(url, key, options)
  const verified = await recovery.auth.verifyOtp({ token_hash: generated.data.properties.hashed_token, type: 'recovery' })
  check(verified.error)
  assert.equal(verified.data.user.id, userId)
  // Admin links do not carry the browser's PKCE challenge. Establish the real
  // recovery session explicitly; do not weaken the app's callback validation.
  await page.goto('http://localhost:3000/login')
  await page.waitForFunction(() => document.querySelector('#__nuxt')?.__vue_app__?.$nuxt?.isHydrating === false)
  const established = await page.evaluate(async session => {
    const client = document.querySelector('#__nuxt').__vue_app__.$nuxt.$supabase.client
    const { error } = await client.auth.setSession(session)
    return !error
  }, { access_token: verified.data.session.access_token, refresh_token: verified.data.session.refresh_token })
  assert.equal(established, true)
  await page.goto(redirectTo)
  stage = 'real recovery page and verified account'
  await expect(page.getByLabel('Kata sandi baru', { exact: true })).toBeVisible({ timeout: 20000 })
  await expect(page.locator('.account')).toContainText(email)
  report.recoveryPage = true
  stage = 'change password in browser'
  await page.getByLabel('Kata sandi baru', { exact: true }).fill(newPassword)
  await page.getByLabel('Konfirmasi kata sandi baru', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Simpan kata sandi baru', exact: true }).click()
  await expect(page.locator('.success-message')).toHaveText('Kata sandi berhasil diperbarui.', { timeout: 20000 })
  report.passwordChanged = true
  await expect(page.getByRole('link', { name: 'Masuk dengan kata sandi baru', exact: true })).toBeVisible()
  const cookies = await context.cookies()
  assert.equal(cookies.some(cookie => cookie.name.includes('-auth-token') && !cookie.name.endsWith('-code-verifier')), false)
  report.localSessionCleared = true
  stage = 'old password rejection'
  const oldClient = createClient(url, key, options)
  const rejected = await oldClient.auth.signInWithPassword({ email, password: oldPassword })
  assert.equal(rejected.error?.code, 'invalid_credentials')
  report.oldPasswordRejected = true
  stage = 'login with new password'
  await page.getByRole('link', { name: 'Masuk dengan kata sandi baru', exact: true }).click()
  await page.getByLabel('Alamat email').fill(email)
  await page.getByLabel('Kata sandi', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Masuk ke Dompet Santai', exact: true }).click()
  await expect(page.getByTestId('page-title')).toBeVisible({ timeout: 20000 })
  report.newPasswordLogin = true
  console.log('PASS live Auth: verified recovery page, password changed, local session cleared, old password rejected, new password login')
  console.log('Email delivery and the email PKCE callback are not verified by this one-time-token test.')
} catch (error) {
  // Playwright errors can include credential-bearing URLs; print only safe fields.
  const navigationError = String(error.message).match(/net::[A-Z_]+/)?.[0]
  if (page && !page.isClosed()) report.pageState = await page.evaluate(() => ({ path: location.pathname, queryKeys: [...new URL(location.href).searchParams.keys()], fragmentKeys: [...new URLSearchParams(location.hash.slice(1)).keys()], invalidLinkVisible: document.querySelector('.error-message')?.textContent?.includes('Tautan pemulihan') ?? false })).catch(() => null)
  console.error(JSON.stringify({ stage, name: error.name, code: error.code, status: error.status, navigationError }))
  process.exitCode = 1
} finally {
  await browser?.close().catch(() => {})
  if (userId) {
    const removed = await admin.auth.admin.deleteUser(userId)
    report.temporaryAccountRemoved = !removed.error
    if (removed.error) { console.error('Temporary recovery account cleanup failed'); process.exitCode = 1 }
  }
  await mkdir('.cache/verification', { recursive: true })
  await writeFile('.cache/verification/password-reset-result.json', JSON.stringify({ ...report, result: process.exitCode ? 'failed' : 'passed-without-email-transport' }, null, 2))
  if (report.temporaryAccountRemoved) console.log('Temporary recovery test account cleaned up.')
}
