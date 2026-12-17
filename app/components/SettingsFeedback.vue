<script setup lang="ts">
const { t } = useAppLanguage()


defineProps<{ notice?: string; error?: string }>()
</script>

<template>
  <p v-if="error" class="settings-feedback settings-feedback--error" role="alert">{{ t(error) }}</p>
  <p v-else-if="notice" class="settings-feedback" role="status">{{ t(notice) }}</p>
</template>

<style scoped>
.settings-feedback { margin: .8rem 0; padding: .75rem .9rem; border: 1px solid color-mix(in srgb, var(--teal) 25%, var(--line)); border-radius: .75rem; color: var(--teal); background: color-mix(in srgb, var(--teal) 8%, var(--surface)); font-size: var(--settings-copy-size, .85rem); line-height: 1.6; overflow-wrap: anywhere; }
.settings-feedback--error { color: var(--danger); background: color-mix(in srgb, var(--danger) 8%, var(--surface)); border-color: color-mix(in srgb, var(--danger) 30%, var(--line)); }
</style>
