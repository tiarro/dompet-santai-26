<script setup lang="ts">
import { maxNoteAmount } from '~/utils/notes'
import { parseRupiahInput } from '~/utils/rupiahInput'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ modelValue: string | number; minAmount?: number; disabled?: boolean }>(), { minAmount: 0 })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const invalidInput = defineModel<boolean>('invalid', { default: false })
const { t } = useAppLanguage()
const input = ref<HTMLInputElement | null>(null)
const model = computed({
  get: () => Number.isNaN(props.modelValue) ? '' : String(props.modelValue),
  set: value => emit('update:modelValue', value),
})
const { display, invalid, beforeInput, onInput, onPaste } = useRupiahInput(model, invalidInput)
const errorId = useId()
const attrs = useAttrs()
const inputAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'class')))
const digits = computed(() => parseRupiahInput(model.value))
const error = computed(() => {
  if (props.disabled) return ''
  if (invalid.value) return t('Nominal hanya boleh berisi angka tanpa desimal.')
  if (model.value === '' || (digits.value !== null && Number(digits.value) >= props.minAmount && Number(digits.value) <= maxNoteAmount)) return ''
  return t(props.minAmount === 0 ? 'Masukkan rupiah bulat dari 0 hingga 999.999.999.999.' : 'Isi nominal Rp1 sampai Rp999.999.999.999, tanpa desimal.')
})
watchEffect(() => input.value?.setCustomValidity(error.value))
defineExpose({ focus: () => input.value?.focus(), reportValidity: () => input.value?.reportValidity() ?? true })
</script>

<template>
  <span class="rupiah-field" :class="$attrs.class">
    <span class="rupiah-entry" :class="{ 'rupiah-entry--invalid': error }">
      <span class="rupiah-prefix" aria-hidden="true">Rp</span>
      <input
        v-bind="inputAttrs"
        ref="input"
        :value="display"
        :disabled="disabled"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :placeholder="String(attrs.placeholder ?? '0')"
        maxlength="24"
        :aria-invalid="!!error || attrs['aria-invalid'] === true || attrs['aria-invalid'] === 'true'"
        :aria-describedby="[attrs['aria-describedby'], error ? errorId : null].filter(Boolean).join(' ') || undefined"
        @beforeinput="beforeInput"
        @input="onInput"
        @paste="onPaste"
      >
    </span>
    <span v-if="error" :id="errorId" class="rupiah-error" role="alert">{{ error }}</span>
  </span>
</template>

<style scoped>
.rupiah-field { display: grid; gap: .3rem; min-width: 0; }
.rupiah-entry { display: flex; align-items: center; gap: .5rem; min-width: 0; min-height: 2.7rem; padding: 0 .75rem; border: 1px solid var(--line); border-radius: .5rem; color: var(--muted); background: var(--surface); }
.rupiah-entry:focus-within { outline: 2px solid var(--teal); outline-offset: 2px; }
.rupiah-entry--invalid { border-color: var(--danger, #c03960); }
.rupiah-prefix { flex: none; font: inherit; }
.rupiah-entry input { flex: 1; width: 100%; min-width: 0; min-height: 2.7rem; margin: 0; padding: .6rem 0; border: 0; outline: 0; box-shadow: none; border-radius: 0; color: var(--ink); background: transparent; font: inherit; font-variant-numeric: tabular-nums; }
.rupiah-error { color: var(--danger, #c03960); font-size: .8rem; line-height: 1.4; }
@media (max-width: 640px) { .rupiah-entry input { font-size: 1rem; } }
</style>
