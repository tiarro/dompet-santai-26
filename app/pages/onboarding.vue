<script setup lang="ts">
const { t } = useAppLanguage()
const supabase = useSupabaseClient()
const route = useRoute()
const router = useRouter()
useHead(() => ({
  title: t('Dompet Santai - Onboarding'),
  link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' }],
}))

onMounted(async () => {
  if (typeof route.query.code !== 'string') return
  const { error } = await supabase.auth.initialize()
  if (error) return
  const { data } = await supabase.auth.getSession()
  if (!data.session) return

  // Keep Nuxt's route in sync after Supabase completes the confirmation exchange.
  const query = { ...route.query }
  delete query.code
  delete query.sb_flow_id
  await router.replace({ path: route.path, query })
})
</script>

<template>
  <OnboardingPage />
</template>
