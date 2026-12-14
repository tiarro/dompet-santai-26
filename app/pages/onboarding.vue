<script setup lang="ts">
const { t } = useAppLanguage()
useHead(() => ({
  title: t('Dompet Santai - Onboarding'),
  link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' }],
}))
</script>

<template>
  <OnboardingPage />
</template>