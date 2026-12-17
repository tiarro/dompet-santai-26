<script setup lang="ts">
const { theme } = useTheme()

useHead(() => ({
  title: 'Dompet Santai',
  link: [
    { rel: 'icon', href: '/brand/saldo-tumbuh-192.png', type: 'image/png', sizes: '192x192' },
    { rel: 'apple-touch-icon', href: '/brand/saldo-tumbuh-192.png' },
  ],
  meta: [{ name: 'theme-color', content: theme.value === 'dark' ? '#18151f' : '#f8f6fc' }],
}))
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
