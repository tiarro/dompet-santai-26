export function useAssistantRequest() {
  const supabase = useSupabaseClient()

  async function assistantHeaders() {
    const { data, error } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (error || !token) throw createError({ statusCode: 401, statusMessage: 'Sign in to use the assistant' })
    return { Authorization: `Bearer ${token}` }
  }

  return assistantHeaders
}
