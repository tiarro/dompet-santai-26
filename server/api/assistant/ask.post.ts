import { assistantAccount } from '../../utils/assistantData'
import { answerAssistant } from '../../utils/assistantAnswers'
import { parseAssistantRequest } from '../../utils/assistantPlan'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const config = useRuntimeConfig(event)
  const { client, owner } = await assistantAccount(event, config.public.supabase)
  return answerAssistant(client, owner, parseAssistantRequest(await readBody(event)), config.assistant)
})
