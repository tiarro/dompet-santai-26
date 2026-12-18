import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createError, getHeader, type H3Event } from 'h3'
import type { AssistantTelegramLink } from '../../shared/types/assistant'
import { assistantClient, type FinanceClient } from './assistantData'

interface TelegramConfig { telegramBot: string; telegramGatewayKey: string }
const challengeLifetime = 5 * 60_000
const clearedChallenge = { pending_telegram_user_id: null, pending_account: null, challenge_hash: null, expires_at: null }
const hashChallenge = (code: string) => createHash('sha256').update(code).digest('hex')
const linkError = () => createError({ statusCode: 503, statusMessage: 'Telegram integration is unavailable' })

export function telegramEnabled(config: TelegramConfig, secretKey: string) {
  return Boolean(secretKey && /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(config.telegramBot) && config.telegramGatewayKey.length >= 32)
}

export function telegramGateway(event: H3Event, url: string, secretKey: string, config: TelegramConfig) {
  if (!telegramEnabled(config, secretKey)) throw linkError()
  const provided = Buffer.from(getHeader(event, 'authorization') ?? '')
  const expected = Buffer.from(`Bearer ${config.telegramGatewayKey}`)
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid Telegram gateway credentials' })
  }
  return assistantClient(url, secretKey)
}

export function telegramUserId(value: unknown) {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : value
  if (typeof id !== 'string' || !/^[1-9][0-9]{0,15}$/.test(id)) throw createError({ statusCode: 400, statusMessage: 'Invalid Telegram account ID' })
  return id
}

export async function telegramLinkStatus(client: FinanceClient, owner: string): Promise<AssistantTelegramLink> {
  const { data, error } = await client.from('assistant_telegram_accounts')
    .select('telegram_user_id,pending_telegram_user_id,pending_account,expires_at').eq('user_id', owner).maybeSingle()
  if (error) throw linkError()
  if (data?.telegram_user_id) return { status: 'linked' }
  if (!data?.expires_at || Date.parse(data.expires_at) <= Date.now()) return { status: 'unlinked' }
  if (!data.pending_telegram_user_id) return { status: 'awaiting' }
  return { status: 'confirm', telegramId: data.pending_telegram_user_id, account: data.pending_account }
}

export async function startTelegramLink(client: FinanceClient, owner: string, username: string, timezone: string, language: 'id' | 'en') {
  if ((await telegramLinkStatus(client, owner)).status === 'linked') throw createError({ statusCode: 409, statusMessage: 'Telegram is already linked' })
  const code = randomBytes(32).toString('base64url')
  const { error } = await client.from('assistant_telegram_accounts').upsert({
    ...clearedChallenge, user_id: owner, challenge_hash: hashChallenge(code),
    expires_at: new Date(Date.now() + challengeLifetime).toISOString(), timezone, language,
  })
  if (error) throw linkError()
  return { url: `https://t.me/${username}?start=ds_${code}` }
}

export async function claimTelegramLink(client: FinanceClient, id: string, parameter: unknown, username: unknown) {
  if (typeof parameter !== 'string' || !/^ds_[A-Za-z0-9_-]{43}$/.test(parameter)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid Telegram link' })
  }
  const account = typeof username === 'string' && /^[A-Za-z0-9_]{1,32}$/.test(username) ? `@${username}` : null
  const { data, error } = await client.from('assistant_telegram_accounts')
    .update({ challenge_hash: null, pending_telegram_user_id: id, pending_account: account })
    .eq('challenge_hash', hashChallenge(parameter.slice(3))).gt('expires_at', new Date().toISOString())
    .is('telegram_user_id', null).select('user_id').maybeSingle()
  if (error) throw linkError()
  if (!data) throw createError({ statusCode: 410, statusMessage: 'Telegram link has expired or has already been used' })
}

export async function confirmTelegramLink(client: FinanceClient, owner: string, id: string) {
  const { data, error } = await client.from('assistant_telegram_accounts')
    .update({ ...clearedChallenge, telegram_user_id: id }).eq('user_id', owner)
    .eq('pending_telegram_user_id', id).gt('expires_at', new Date().toISOString()).is('telegram_user_id', null)
    .select('user_id').maybeSingle()
  if (error?.code === '23505') throw createError({ statusCode: 409, statusMessage: 'This Telegram account is already linked' })
  if (error) throw linkError()
  if (!data) throw createError({ statusCode: 410, statusMessage: 'Telegram link has expired or has changed' })
}

export async function unlinkTelegram(client: FinanceClient, owner: string) {
  const { error } = await client.from('assistant_telegram_accounts').delete().eq('user_id', owner)
  if (error) throw linkError()
}

export async function linkedTelegramOwner(client: FinanceClient, id: string) {
  const { data, error } = await client.from('assistant_telegram_accounts').select('user_id,language,timezone')
    .eq('telegram_user_id', id).maybeSingle()
  if (error) throw linkError()
  if (!data) throw createError({ statusCode: 403, statusMessage: 'Link and confirm your account in Dompet Santai first' })
  return data
}
