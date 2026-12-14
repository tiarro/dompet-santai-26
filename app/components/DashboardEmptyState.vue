<script setup lang="ts">
defineProps<{ icon: string; message: string; description?: string; actionLabel: string; to?: string; disabled?: boolean }>()
const emit = defineEmits<{ action: [] }>()
const { t } = useAppLanguage()
</script>

<template>
  <div class="home-empty-state">
    <span class="empty-icon material-symbols-outlined" aria-hidden="true">{{ icon }}</span>
    <p>{{ t(message) }}</p>
    <span v-if="description" class="empty-description">{{ t(description) }}</span>
    <NuxtLink v-if="to" :to="to" class="primary home-empty-action"><span class="material-symbols-outlined" aria-hidden="true">add</span>{{ t(actionLabel) }}</NuxtLink>
    <button v-else class="primary home-empty-action" type="button" :disabled="disabled" @click="emit('action')"><span class="material-symbols-outlined" aria-hidden="true">add</span>{{ t(actionLabel) }}</button>
  </div>
</template>

<style scoped>
.home-empty-state { display: grid; flex: 1; box-sizing: border-box; min-width: 0; min-height: 12rem; align-content: center; justify-items: center; gap: .75rem; padding: 1rem 0; color: var(--muted); text-align: center; }
.empty-icon { display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: 1rem; background: color-mix(in srgb, var(--teal) 12%, var(--surface)); color: var(--teal); font-size: 2rem; }
p { max-width: 24rem; margin: 0; color: var(--ink); font-size: .82rem; font-weight: 700; line-height: 1.6; overflow-wrap: anywhere; }
.empty-description { max-width: 28rem; font-size: .75rem; line-height: 1.6; overflow-wrap: anywhere; }
.home-empty-state .home-empty-action { display: inline-flex; box-sizing: border-box; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; max-width: 100%; padding: .65rem 1rem; border: 1px solid var(--teal); border-radius: .75rem; color: #fff; font: inherit; font-size: .8125rem; font-weight: 800; line-height: 1.4; text-decoration: none; text-align: center; cursor: pointer; }
.home-empty-action > .material-symbols-outlined { flex: none; font-size: 1.125rem; }
.home-empty-state .home-empty-action.primary:is(:hover, :focus-visible):not(:disabled):not([aria-disabled="true"]) { color: #fff; }
.home-empty-action:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.home-empty-action:disabled { opacity: .5; cursor: default; }
</style>
