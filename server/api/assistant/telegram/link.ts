import { assistantAccount, assistantClient } from '../../../utils/assistantData'
import { confirmTelegramLink, startTelegramLink, telegramEnabled, telegramLinkStatus, telegramUserId, unlinkTelegram } from '../../../utils/assistantTelegram'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const config = useRuntimeConfig(event)
  const { url, key } = config.public.supabase
  const secretKey = config.profileStorage.secretKey
  const { owner } = await assistantAccount(event, { url, key })
  const method = getMethod(event)
  if (!telegramEnabled(config.assistant, secretKey)) {
    if (method === 'GET') return { status: 'unavailable' }
    throw createError({ statusCode: 503, statusMessage: 'Telegram integration is unavailable' })
  }

  const client = assistantClient(url, secretKey)
  const botUrl = `https://t.me/${config.assistant.telegramBot}`
  if (method === 'GET') {
    const link = await telegramLinkStatus(client, owner)
    return link.status === 'linked' ? { ...link, url: botUrl } : link
  }
  if (method === 'DELETE') {
    await unlinkTelegram(client, owner)
    return { status: 'unlinked' }
  }
  assertMethod(event, 'POST')
  const body = await readBody(event)
  if (body?.action === 'start') {
    const timezone = typeof body.timezone === 'string' && body.timezone.length > 0 && body.timezone.length <= 64 ? body.timezone : 'Asia/Jakarta'
    return startTelegramLink(client, owner, config.assistant.telegramBot, timezone, body.language === 'en' ? 'en' : 'id')
  }
  if (body?.action === 'confirm') {
    await confirmTelegramLink(client, owner, telegramUserId(body.telegramId))
    return { status: 'linked', url: botUrl }
  }
  throw createError({ statusCode: 400, statusMessage: 'Invalid Telegram link action' })
})
