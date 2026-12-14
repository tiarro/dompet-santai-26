<script setup lang="ts">
const { t } = useAppLanguage()
useHead(() => ({ title: t('Daftar - Dompet Santai') }))
</script>

<template>
  <LoginPage mode="register" />
</template>
