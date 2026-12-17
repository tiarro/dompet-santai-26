<script setup lang="ts">
const { t } = useAppLanguage()


type BillStatusTab = 'pending' | 'paid'

const props = defineProps<{ modelValue: BillStatusTab }>()
const emit = defineEmits<{ 'update:modelValue': [value: BillStatusTab] }>()
const tabButtons = ref<HTMLButtonElement[]>([])

function setTabButton(element: unknown, index: number) {
  if (typeof HTMLButtonElement !== 'undefined' && element instanceof HTMLButtonElement) tabButtons.value[index] = element
}

function focusTab(value: BillStatusTab, options?: FocusOptions) {
  tabButtons.value[value === 'pending' ? 0 : 1]?.focus(options)
}

function select(value: BillStatusTab, focus = false) {
  emit('update:modelValue', value)
  if (focus) nextTick(() => focusTab(value))
}

function onKeydown(event: KeyboardEvent, current: BillStatusTab) {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    select(current === 'pending' ? 'paid' : 'pending', true)
  } else if (event.key === 'Home') {
    event.preventDefault()
    select('pending', true)
  } else if (event.key === 'End') {
    event.preventDefault()
    select('paid', true)
  }
}

defineExpose({ focusTab })
</script>

<template>
  <div class="bill-tabs" role="tablist" :aria-label="t('Status tagihan')">
    <button
      id="bill-pending-tab"
      :ref="element => setTabButton(element, 0)"
      type="button"
      role="tab"
      aria-controls="bill-pending-panel"
      :aria-selected="props.modelValue === 'pending'"
      :tabindex="props.modelValue === 'pending' ? 0 : -1"
      @click="select('pending')"
      @keydown="onKeydown($event, 'pending')"
    >
      <span class="material-symbols-outlined" aria-hidden="true">pending_actions</span>
      {{ t("Belum lunas") }}
    </button>
    <button
      id="bill-paid-tab"
      :ref="element => setTabButton(element, 1)"
      type="button"
      role="tab"
      aria-controls="bill-paid-panel"
      :aria-selected="props.modelValue === 'paid'"
      :tabindex="props.modelValue === 'paid' ? 0 : -1"
      @click="select('paid')"
      @keydown="onKeydown($event, 'paid')"
    >
      <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
      {{ t("Lunas") }}
    </button>
  </div>
</template>

<style scoped>
.bill-tabs { display: flex; align-items: center; gap: .2rem; width: fit-content; max-width: 100%; box-sizing: border-box; overflow-x: auto; margin-top: .75rem; padding: .25rem; border: 1px solid var(--line); border-radius: 1.75rem; background: var(--surface); }
button { display: inline-flex; flex: 1 0 auto; align-items: center; justify-content: center; gap: .4rem; min-height: 2.65rem; padding: .5rem 1.1rem; border: 0; border-radius: 1.5rem; color: var(--muted); background: transparent; font: inherit; font-size: .875rem; font-weight: 700; line-height: 1.3; white-space: nowrap; cursor: pointer; }
.material-symbols-outlined { flex: none; font-size: 1.125rem; }
button:hover { color: var(--teal); background: var(--teal-soft); }
button[aria-selected="true"] { color: var(--teal-dark); background: var(--teal-pale); }
button:focus-visible { outline: 3px solid var(--teal); outline-offset: -2px; }
@media (max-width: 640px) {
  button { font-size: .75rem; }
}
</style>
