import { answerAssistant } from '../../../utils/assistantAnswers'
import { parseAssistantRequest } from '../../../utils/assistantPlan'
import { claimTelegramLink, linkedTelegramOwner, telegramGateway, telegramUserId } from '../../../utils/assistantTelegram'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const config = useRuntimeConfig(event)
  const client = telegramGateway(event, config.public.supabase.url, config.profileStorage.secretKey, config.assistant)
  const body = await readBody(event)
  if (body?.chatType !== 'private') throw createError({ statusCode: 403, statusMessage: 'Private Telegram chats only' })
  const id = telegramUserId(body.telegramUserId)
  if (body.action === 'claim') {
    await claimTelegramLink(client, id, body.parameter, body.username)
    return { status: 'awaiting_confirmation' }
  }
  if (body.action !== 'ask') throw createError({ statusCode: 400, statusMessage: 'Invalid Telegram gateway action' })
  const owner = await linkedTelegramOwner(client, id)
  const request = parseAssistantRequest({ question: body.question, action: body.topic, language: owner.language, timezone: owner.timezone })
  const answer = await answerAssistant(client, owner.user_id, request, config.assistant, true)
  const lines = [
    ...(answer.metrics ?? []).map(metric => `${metric.label}: ${metric.value}`),
    ...(answer.items ?? []).map(item => `${item.label} · ${item.value}\n${item.detail}`),
  ]
  const reply = [answer.title, answer.detail, ...lines].filter(Boolean).join('\n\n')
  return { ...answer, reply }
})
