<script setup lang="ts">
defineProps<{ iconOnlyOnMobile?: boolean }>()
const { t } = useAppLanguage()
const { online, loading, saving, refresh } = useCloudFinance()
const label = computed(() => t(loading.value ? 'Memuat ulang…' : 'Muat ulang riwayat'))
</script>

<template>
  <button
    v-if="online" type="button" class="reload-history" :class="{ 'reload-history--compact': iconOnlyOnMobile }"
    :disabled="loading || saving" :title="label" :aria-label="label" :aria-busy="loading" @click="refresh()"
  >
    <span v-if="loading" class="history-spinner" aria-hidden="true" />
    <span v-else class="material-symbols-outlined" aria-hidden="true">refresh</span>
    <span class="reload-history__label">{{ label }}</span>
  </button>
</template>

<style scoped>
.reload-history {
  display: inline-flex;
  min-height: 2.75rem;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: .35rem;
  padding: .45rem .7rem;
  border: 1px solid var(--line);
  border-radius: .75rem;
  color: var(--teal);
  background: var(--history-list-tint);
  font-size: .78rem;
  font-weight: 750;
  cursor: pointer;
}
.reload-history .material-symbols-outlined { font-size: 1.1rem; }
.reload-history:hover:not(:disabled) { border-color: var(--teal); }
.reload-history:disabled { opacity: .6; cursor: wait; }
@media (max-width: 640px) {
  .reload-history--compact { width: 2.75rem; padding-inline: 0; }
  .reload-history--compact > .reload-history__label { display: none; }
}
@media (max-width: 400px) {
  .reload-history { min-width: 2.75rem; }
  .reload-history__label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
</style>
