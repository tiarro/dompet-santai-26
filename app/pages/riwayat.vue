<script setup lang="ts">
const { t } = useAppLanguage()
const user = useSupabaseUser()
useHead(() => ({ title: t('Riwayat - Dompet Santai') }))
if (!user.value) await navigateTo('/login', { redirectCode: 302 })
</script>

<template>
  <DashboardHome v-if="user" section="history" />
</template>
