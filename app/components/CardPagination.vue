<script setup lang="ts" generic="T">
import NumberedPagination from './NumberedPagination.vue'

const { t } = useAppLanguage()


const props = withDefaults(defineProps<{
  items: readonly T[]
  label: string
  resetKey?: string
  pageSize?: number
  numbered?: boolean
  hideSinglePage?: boolean
}>(), { pageSize: 5 })
const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(props.items.length / props.pageSize)))
const currentPage = computed(() => Math.min(page.value, pages.value))
const start = computed(() => (currentPage.value - 1) * props.pageSize)
const visible = computed(() => props.items.slice(start.value, start.value + props.pageSize))
watch(pages, count => { page.value = Math.min(page.value, count) })
watch(() => props.resetKey, () => { page.value = 1 })
</script>

<template>
  <div class="paginated-card">
    <slot :items="visible" />
    <NumberedPagination
      v-if="numbered && items.length && (!hideSinglePage || pages > 1)"
      class="history-pagination"
      show-numbers-on-mobile
      :page="currentPage"
      :page-count="pages"
      :page-size="pageSize"
      :total="items.length"
      item-label=""
      :navigation-label="t('Halaman {label}', { label: t(label) })"
      @change="page = $event"
    />
    <nav v-else-if="items.length > props.pageSize" class="card-pagination" :aria-label="t('Halaman {label}', { label: t(label) })">
      <span role="status">{{ start + 1 }}–{{ Math.min(start + props.pageSize, items.length) }} {{ t("dari") }} {{ items.length }}</span>
      <div class="page-buttons">
        <button type="button" :disabled="currentPage === 1" :aria-label="t('Halaman sebelumnya {label}', { label: t(label) })" @click="page = currentPage - 1">{{ t("Sebelumnya") }}</button>
        <span>{{ currentPage }} / {{ pages }}</span>
        <button type="button" :disabled="currentPage === pages" :aria-label="t('Halaman berikutnya {label}', { label: t(label) })" @click="page = currentPage + 1">{{ t("Berikutnya") }}</button>
      </div>
    </nav>
  </div>
</template>

<style scoped>
.paginated-card { min-width: 0; }
.paginated-card > .numbered-pagination.history-pagination { margin-top: auto; padding-top: .7rem; }
.card-pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; margin-top: var(--home-space, 1rem); padding-top: 1rem; border-top: 1px solid var(--line); color: var(--muted); font-size: .75rem; }
.page-buttons { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
button { min-height: 2.75rem; padding: .5rem .65rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); color: var(--ink); font: inherit; cursor: pointer; }
button:disabled { opacity: .45; cursor: default; }
button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
</style>
