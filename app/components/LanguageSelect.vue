<script setup lang="ts">
const { language, t } = useAppLanguage()
withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })

const id = useId()
const choices = [
  { value: 'id', short: 'ID', label: 'Bahasa Indonesia' },
  { value: 'en', short: 'EN', label: 'English' },
] as const
</script>

<template>
  <fieldset
    class="language-setting"
    :class="{ 'language-setting--compact': compact }"
    :aria-describedby="compact ? undefined : `${id}-hint`"
  >
    <legend>
      <span class="language-legend"><span class="material-symbols-outlined" aria-hidden="true">language</span>{{ t('Bahasa') }}</span>
    </legend>
    <div class="language-options">
      <span v-if="compact" class="language-globe material-symbols-outlined" aria-hidden="true">language</span>
      <label v-for="choice in choices" :key="choice.value" class="language-choice" :lang="choice.value">
        <input v-model="language" type="radio" :name="id" :value="choice.value" :aria-label="choice.label" />
        <span class="language-choice__face">
          {{ compact ? choice.short : choice.label }}
          <span v-if="!compact" class="language-check material-symbols-outlined" aria-hidden="true">check</span>
        </span>
      </label>
    </div>
    <p v-if="!compact" :id="`${id}-hint`">{{ t('Bahasa langsung diterapkan dan disimpan di browser ini.') }}</p>
  </fieldset>
</template>

<style scoped>
.language-setting { min-width: 0; margin: 1.25rem 0; padding: 0; border: 0; }
legend { padding: 0; }
.language-legend { display: flex; align-items: center; gap: .45rem; margin-bottom: .6rem; color: var(--ink); font-size: var(--settings-label-size, .875rem); font-weight: 750; }
.language-legend > span, .language-globe { color: var(--teal); font-size: 1.125rem; }
.language-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .3rem;
  max-width: 25rem;
  padding: .3rem;
  border: 1px solid var(--line);
  border-radius: 1rem;
  background: var(--canvas);
}
.language-choice { position: relative; min-width: 0; }
.language-choice input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.language-choice__face {
  display: flex;
  min-height: 3rem;
  height: 100%;
  align-items: center;
  justify-content: space-between;
  gap: .25rem;
  padding: .4rem .65rem;
  border: 1px solid transparent;
  border-radius: .72rem;
  color: var(--ink);
  font-size: var(--settings-label-size, .875rem);
  font-weight: 700;
  line-height: 1.25;
}
.language-choice:hover .language-choice__face { background: var(--surface); }
.language-choice input:checked + .language-choice__face {
  border-color: color-mix(in srgb, var(--teal) 36%, var(--line));
  color: var(--teal-dark);
  background: linear-gradient(145deg, var(--teal-pale), var(--teal-soft));
}
.language-choice input:focus-visible + .language-choice__face { outline: 2px solid var(--teal); outline-offset: -3px; }
.language-check { visibility: hidden; flex-shrink: 0; font-size: 1rem; }
.language-choice input:checked + .language-choice__face .language-check { visibility: visible; }
p { margin: .5rem 0 0; color: var(--muted); font-size: var(--settings-copy-size, .79rem); line-height: 1.5; }
.language-setting--compact { margin: 0; }
.language-setting--compact legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.language-setting--compact .language-options { grid-template-columns: auto repeat(2, minmax(2.75rem, 1fr)); align-items: center; gap: .15rem; padding: .15rem; border-radius: 999px; }
.language-globe { margin: 0 .2rem 0 .35rem; }
.language-setting--compact .language-choice__face { min-height: 44px; justify-content: center; padding: .25rem; border-radius: 999px; font-size: .75rem; }
</style>
