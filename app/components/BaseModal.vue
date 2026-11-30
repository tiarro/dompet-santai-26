<script setup lang="ts">
const props = withDefaults(defineProps<{ width?: number }>(), { width: 700 })
const dialog = ref<HTMLDialogElement | null>(null)

function showModal() { if (dialog.value && !dialog.value.open) dialog.value.showModal() }
function close() { dialog.value?.close() }
function querySelector<T extends Element = Element>(selector: string): T | null {
  return dialog.value?.querySelector<T>(selector) ?? null
}
function querySelectorAll<T extends Element = Element>(selector: string): T[] {
  return Array.from(dialog.value?.querySelectorAll<T>(selector) ?? [])
}
defineExpose({ get open() { return dialog.value?.open ?? false }, showModal, close, querySelector, querySelectorAll })
</script>

<template>
  <dialog ref="dialog" class="base-modal" :style="{ '--modal-width': props.width + 'px' }" @cancel.stop.prevent>
    <slot />
  </dialog>
</template>

<style scoped>
.base-modal {
  --modal-height: 80dvh;
  box-sizing: border-box;
  width: min(var(--modal-width), calc(100vw - var(--modal-gutter, 2rem)));
  max-width: calc(100vw - var(--modal-gutter, 2rem));
  height: var(--modal-height);
  max-height: var(--modal-height);
}
@media (min-width: 48rem) {
  .base-modal { --modal-height: 85dvh; }
}
</style>
