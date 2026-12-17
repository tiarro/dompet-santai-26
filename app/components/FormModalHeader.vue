<script setup lang="ts">
defineProps<{
  idPrefix: string
  title: string
  description: string
  icon: string
  closeLabel: string
  busy?: boolean
}>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <div class="form-modal-handle" aria-hidden="true" />
  <header class="form-modal-header">
    <div class="form-modal-heading">
      <span class="heading-icon material-symbols-outlined" aria-hidden="true">{{ icon }}</span>
      <div class="form-modal-copy">
        <h2 :id="idPrefix + '-title'">{{ title }}</h2>
        <p :id="idPrefix + '-description'">{{ description }}</p>
      </div>
    </div>
    <button class="form-modal-close" type="button" :disabled="busy" :aria-label="closeLabel" @click="emit('close')">
      <span class="material-symbols-outlined" aria-hidden="true">close</span>
    </button>
  </header>
</template>

<style scoped>
.form-modal-handle { display: none; }
.form-modal-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  padding: 1.4rem 1.5rem 1.15rem;
  border-bottom: 1px solid var(--line);
}
.form-modal-heading { display: flex; min-width: 0; align-items: center; gap: .75rem; }
.form-modal-copy { min-width: 0; overflow-wrap: anywhere; }
.heading-icon {
  display: grid;
  place-items: center;
  width: 2.7rem;
  height: 2.7rem;
  flex: none;
  border-radius: .9rem;
  color: var(--teal);
  background: var(--note-selected, color-mix(in srgb, var(--teal) 10%, var(--surface)));
  font-size: 1.6rem;
}
h2 { margin: 0; font-size: 1.2rem; letter-spacing: -.04em; }
p { margin: .25rem 0 0; color: var(--muted); font-size: .72rem; }
.form-modal-close {
  display: grid;
  place-items: center;
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}
.form-modal-close:hover:not(:disabled) { background: var(--canvas); }
.form-modal-close:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.form-modal-close:disabled { opacity: .5; cursor: default; }
@media (width < 640px) {
  .form-modal-handle { display: block; flex: none; width: 2.3rem; height: .25rem; margin: .6rem auto 0; border-radius: 1rem; background: var(--line); }
  .form-modal-header { padding: .8rem 1.1rem 1rem; }
  .heading-icon { display: none; }
  h2 { font-size: 1.1rem; }
}
</style>
