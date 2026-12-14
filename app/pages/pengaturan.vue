<script setup lang="ts">
const { t } = useAppLanguage()
const user = useSupabaseUser()
useHead(() => ({ title: t('Pengaturan - Dompet Santai') }))
if (!user.value) await navigateTo('/login', { redirectCode: 302 })
watch(user, value => { if (!value) navigateTo('/login') })
</script>
<template><DashboardHome v-if="user" section="settings" /></template>
