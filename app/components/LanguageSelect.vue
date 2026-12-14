<script setup lang="ts">
const { language, t } = useAppLanguage()
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

const id = useId()
</script>

<template>
  <div class="language-setting" :class="{ 'language-setting--compact': compact }">
    <label :for="id"><span class="material-symbols-outlined" aria-hidden="true">language</span>{{ t('Bahasa') }}</label>
    <select :id="id" v-model="language" :aria-label="t('Bahasa')">
      <option value="id" lang="id">Bahasa Indonesia</option>
      <option value="en" lang="en">English</option>
    </select>
    <p v-if="!compact">{{ t('Bahasa langsung diterapkan dan disimpan di browser ini.') }}</p>
  </div>
</template>

<style scoped>
.language-setting { min-width: 0; margin: 1.25rem 0; }
label { display: flex; align-items: center; gap: .4rem; margin-bottom: .5rem; color: var(--ink); font-size: .84rem; font-weight: 700; }
label > span { color: var(--teal); font-size: 1.125rem; }
select { width: 100%; max-width: 24rem; min-height: 2.8rem; padding: .65rem .8rem; border: 1px solid var(--line); border-radius: .6rem; color: var(--ink); background: var(--canvas); font: inherit; }
select:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
p { margin: .5rem 0 0; color: var(--muted); font-size: .79rem; line-height: 1.5; }
.language-setting--compact { margin: 0; }
.language-setting--compact label { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.language-setting--compact select { max-width: 9.5rem; min-height: 44px; padding: .45rem .5rem; font-size: 1rem; }
@media (max-width: 48rem) { select { font-size: 1rem; } }
</style>
