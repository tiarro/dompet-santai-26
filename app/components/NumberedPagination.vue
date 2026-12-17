<script setup lang="ts">
const { t, locale } = useAppLanguage()


const props = withDefaults(defineProps<{
  page: number
  pageCount: number
  pageSize: number
  total: number
  itemLabel?: string
  navigationLabel?: string
  showNumbersOnMobile?: boolean
}>(), { itemLabel: 'transaksi', navigationLabel: 'Halaman transaksi' })
const emit = defineEmits<{ change: [page: number] }>()
const format = computed(() => new Intl.NumberFormat(locale.value))
const first = computed(() => (props.page - 1) * props.pageSize + 1)
const last = computed(() => Math.min(props.page * props.pageSize, props.total))

const pageNumbers = computed(() => {
  if (props.pageCount <= 7) return Array.from({ length: props.pageCount }, (_, index) => index + 1)
  const nearbyStart = Math.max(1, Math.min(props.page - 1, props.pageCount - 2))
  const numbers = [...new Set([1, nearbyStart, nearbyStart + 1, nearbyStart + 2, props.pageCount])]
  return numbers.flatMap((page, index): Array<number | string> => {
    const previous = numbers[index - 1]
    if (previous == null || page - previous === 1) return [page]
    if (page - previous === 2) return [page - 1, page]
    return ['gap-' + page, page]
  })
})

function goTo(page: number) {
  if (page >= 1 && page <= props.pageCount && page !== props.page) emit('change', page)
}
</script>

<template>
  <nav class="numbered-pagination" :class="{ 'numbered-pagination--all-sizes': showNumbersOnMobile }" :aria-label="t(navigationLabel)">
    <span class="page-range" role="status">
      {{ format.format(first) }}–{{ format.format(last) }} {{ t("dari") }} {{ format.format(total) }}
      <template v-if="itemLabel">{{ ' ' + t(itemLabel) }}</template>
    </span>
    <div class="page-controls">
      <button type="button" :aria-label="t('Halaman sebelumnya')" :aria-disabled="page === 1" @click="goTo(page - 1)">
        <span class="chevron" aria-hidden="true">{{ showNumbersOnMobile ? '<' : '‹' }}</span>
        <span v-if="!showNumbersOnMobile" class="mobile-label">{{ t("Sebelumnya") }}</span>
      </button>
      <div class="page-numbers">
        <template v-for="item in pageNumbers" :key="item">
          <button
            v-if="typeof item === 'number'"
            type="button"
            :aria-label="t('Halaman ') + item"
            :aria-current="item === page ? 'page' : undefined"
            @click="goTo(item)"
          >{{ format.format(item) }}</button>
          <span v-else class="page-gap" aria-hidden="true">…</span>
        </template>
      </div>
      <span v-if="!showNumbersOnMobile" class="mobile-label page-fraction" aria-current="page">{{ format.format(page) }} / {{ format.format(pageCount) }}</span>
      <button type="button" :aria-label="t('Halaman berikutnya')" :aria-disabled="page === pageCount" @click="goTo(page + 1)">
        <span v-if="!showNumbersOnMobile" class="mobile-label">{{ t("Berikutnya") }}</span>
        <span class="chevron" aria-hidden="true">{{ showNumbersOnMobile ? '>' : '›' }}</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.numbered-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin-top: .75rem; }
.page-range { color: var(--muted); font-size: .78rem; }
.page-controls, .page-numbers { display: flex; align-items: center; gap: .3rem; }
.page-controls button { min-width: 2.75rem; min-height: 2.75rem; padding: .45rem .65rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .78rem; font-weight: 700; cursor: pointer; }
.page-controls button:hover:not([aria-disabled="true"], [aria-current="page"]) { background: color-mix(in srgb, #8064d4 12%, var(--surface)); }
.page-controls button:focus-visible { outline: 2px solid #9578ea; outline-offset: 2px; }
.page-controls button[aria-current="page"], .page-fraction { color: white; background: linear-gradient(145deg, #7355c5, #5a37ab); border-color: transparent; }
.page-controls button[aria-disabled="true"] { opacity: .5; cursor: default; }
.chevron { font-size: 1.25rem; line-height: 1; }
.page-gap { padding: .15rem; color: var(--muted); }
.mobile-label { display: none; }
.numbered-pagination--all-sizes .page-controls { max-width: 100%; }
.numbered-pagination--all-sizes .page-controls > button { flex: none; }
.numbered-pagination--all-sizes .page-numbers { flex-wrap: wrap; justify-content: center; }
@media (max-width: 64rem), (hover: none) and (pointer: coarse) {
  .numbered-pagination--all-sizes .page-controls button {
    min-width: 2.25rem;
    min-height: 2.25rem;
    padding: .25rem .375rem;
  }
}
@media (max-width: 640px) {
  .numbered-pagination--all-sizes { justify-content: center; }
  .numbered-pagination:not(.numbered-pagination--all-sizes) {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
    .page-controls { display: grid; grid-template-columns: 1fr auto 1fr; gap: .4rem; }
    .page-controls button { padding-inline: .35rem; }
    .page-numbers, .chevron { display: none; }
    .mobile-label { display: inline; }
    .page-fraction { border-radius: .6rem; padding: .45rem .55rem; font-size: .78rem; font-weight: 800; white-space: nowrap; }
  }
}
</style>
