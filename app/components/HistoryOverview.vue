<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import HistoryReloadButton from './HistoryReloadButton.vue'
import NumberedPagination from './NumberedPagination.vue'
import HistorySummaryBanner from './HistorySummaryBanner.vue'
import {
  createHistoryIndex, filterHistoryIndex, historyCsvFilename, historyDateLabel as sourceHistoryDateLabel, historyPageSize as pageSize, historyRange,
  historyRunningBalances, historyTotals, historyYesterday, parseHistoryAmount, validHistoryRange, type HistoryPeriod,
} from '~/utils/history'
import { maxNoteAmount, noteAccounts, noteFingerprint, type MoneyNote, type NoteType } from '~/utils/notes'
import type { SavingsMovement } from '~/utils/savings'
import type { CategoryCatalog } from '~/utils/categories'
import { formatRupiah } from '~/utils/currency'
import { transactionReportCsv } from '~/utils/reports'
import ReceiptViewer from './ReceiptViewer.vue'
const { t, locale, language, categoryLabel } = useAppLanguage()

const props = defineProps<{
  notes: MoneyNote[]; catalog: CategoryCatalog; today: string; ready: boolean; error: string
  openings: Record<string, number>; movements: SavingsMovement[]; totalBalance: number
  remove: (note: MoneyNote) => void | Promise<void>
}>()
const emit = defineEmits<{ edit: [note: MoneyNote]; add: []; deleted: [note: MoneyNote] }>()
const { loading } = useCloudFinance()
const listLoading = computed(() => !props.ready || loading.value)
const period = ref<HistoryPeriod>('this-month')
const query = ref('')
const type = ref<NoteType | ''>('')
const account = ref('')
const category = ref('')
const from = ref(props.today.slice(0, 7) + '-01')
const to = ref(props.today)
const inlineFiltersOpen = ref(false)
const phoneFilters = ref(false)
const filterSheetOpen = ref(false)
const filterSheet = ref<InstanceType<typeof BaseModal> | null>(null)
const filterTrigger = ref<HTMLButtonElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)
const filterChips = ref<HTMLElement | null>(null)
const minAmount = ref('')
const maxAmount = ref('')
const range = computed(() => period.value === 'custom' ? { from: from.value, to: to.value } : historyRange(period.value, props.today))
const rangeValid = computed(() => validHistoryRange(range.value.from, range.value.to, props.today))
const amountFrom = computed(() => parseHistoryAmount(minAmount.value))
const amountTo = computed(() => parseHistoryAmount(maxAmount.value))
const amountRangeValid = computed(() =>
  (!minAmount.value.trim() || (amountFrom.value != null && amountFrom.value <= maxNoteAmount))
  && (!maxAmount.value.trim() || (amountTo.value != null && amountTo.value <= maxNoteAmount))
  && (amountFrom.value == null || amountTo.value == null || amountFrom.value <= amountTo.value))
const historyIndex = computed(() => createHistoryIndex(props.notes, props.catalog))
const runningBalances = computed(() => historyRunningBalances(props.notes, props.movements, props.openings))
const filtered = computed(() => rangeValid.value && amountRangeValid.value ? filterHistoryIndex(historyIndex.value, {
  query: query.value, type: type.value, account: account.value, category: category.value,
  amountFrom: amountFrom.value, amountTo: amountTo.value, ...range.value,
}, props.today) : [])
const totals = computed(() => historyTotals(filtered.value))
const page = ref(1)
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const currentPage = computed(() => Math.min(page.value, pageCount.value))
const pageNotes = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filtered.value.slice(start, start + pageSize)
})
const categoryOptions = computed(() => (['expense', 'income'] as const).flatMap(kind =>
  !type.value || type.value === kind ? props.catalog[kind].map(item => ({ value: kind + ':' + item.id, label: categoryLabel(item) + ' (' + t(kind === 'expense' ? 'Pengeluaran' : 'Pemasukan') + ')' })) : []))
const periodLabels = { 'this-month': 'Bulan ini', 'last-month': 'Bulan sebelumnya', custom: 'Rentang tanggal', all: 'Semua tanggal' }
const bannerLabels: Record<HistoryPeriod, string> = {
  'this-month': 'Transaksi bulan ini',
  'last-month': 'Transaksi bulan sebelumnya',
  custom: 'Transaksi dalam rentang tanggal',
  all: 'Transaksi semua tanggal',
}
function downloadCsv() {
  if (!filtered.value.length || !rangeValid.value) return
  const blob = new Blob([transactionReportCsv(filtered.value, props.catalog, language.value)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = historyCsvFilename(period.value, range.value)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const amountFilterLabel = computed(() => {
  const minimum = amountFrom.value == null ? minAmount.value.trim() : formatRupiah(amountFrom.value)
  const maximum = amountTo.value == null ? maxAmount.value.trim() : formatRupiah(amountTo.value)
  if (minimum && maximum) return `${minimum}–${maximum}`
  if (minimum) return t('Mulai {amount}', { amount: minimum })
  return maximum ? t('Hingga {amount}', { amount: maximum }) : ''
})
const advancedFilters = computed(() => [
  ...(type.value ? [{ key: 'type', label: t(type.value === 'expense' ? 'Pengeluaran' : 'Pemasukan') }] : []),
  ...(account.value ? [{ key: 'account', label: t(noteAccounts.find(item => item.id === account.value)?.label ?? account.value) }] : []),
  ...(category.value ? [{ key: 'category', label: categoryOptions.value.find(item => item.value === category.value)?.label ?? category.value }] : []),
  ...(amountFilterLabel.value ? [{ key: 'amount', label: amountFilterLabel.value }] : []),
])
const activeFilters = computed(() => [
  ...(query.value.trim() ? [{ key: 'query', label: t('Cari: ') + query.value.trim() }] : []),
  ...(period.value !== 'this-month' ? [{
    key: 'period',
    label: period.value === 'custom' && rangeValid.value
      ? `${historyDateLabel(from.value)}–${historyDateLabel(to.value)}`
      : t(periodLabels[period.value]),
  }] : []),
  ...advancedFilters.value,
])
function clearFilter(key: string) {
  if (key === 'period') period.value = 'this-month'
  if (key === 'query') query.value = ''
  if (key === 'amount') { minAmount.value = ''; maxAmount.value = '' }
  if (key === 'type') type.value = ''
  if (key === 'account') account.value = ''
  if (key === 'category') category.value = ''
  nextTick(() => (filterChips.value?.querySelector('button') ?? searchInput.value)?.focus())
}
function resetFilters() {
  period.value = 'this-month'; query.value = ''; type.value = ''; account.value = ''; category.value = ''
  minAmount.value = ''; maxAmount.value = ''
  from.value = props.today.slice(0, 7) + '-01'; to.value = props.today
}
function resetFromCard() {
  resetFilters()
  searchInput.value?.focus()
}
watch(type, () => {
  if (category.value && !categoryOptions.value.some(item => item.value === category.value)) category.value = ''
})

const dateRangeError = 'Pilih rentang tanggal yang valid sampai hari ini. Tanggal awal harus sebelum atau sama dengan tanggal akhir.'
const amountRangeError = 'Masukkan nominal rupiah bulat yang valid. Nominal minimum harus lebih kecil atau sama dengan maksimum.'
const sheetResultsLabel = computed(() => {
  if (listLoading.value && !props.error) return t('Memuat riwayat...')
  if (filtered.value.length === 1) return t('Lihat 1 transaksi')
  return t('Lihat {count} transaksi', { count: filtered.value.length.toLocaleString(locale.value) })
})

async function toggleFilters() {
  if (!phoneFilters.value) {
    inlineFiltersOpen.value = !inlineFiltersOpen.value
    return
  }
  filterSheetOpen.value = true
  await nextTick()
  if (filterSheetOpen.value) filterSheet.value?.showModal()
}

function closeFilterSheet(restoreFocus = true) {
  if (!filterSheetOpen.value) return
  filterSheet.value?.close()
  filterSheetOpen.value = false
  if (restoreFocus) filterTrigger.value?.focus({ preventScroll: true })
}

onMounted(() => {
  const phone = window.matchMedia('(max-width: 640px)')
  const updateLayout = () => {
    phoneFilters.value = phone.matches
    if (!phone.matches) closeFilterSheet(false)
  }
  updateLayout()
  phone.addEventListener('change', updateLayout)
  onBeforeUnmount(() => phone.removeEventListener('change', updateLayout))
})
const viewport = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const viewportHeight = ref(480)
const activeNoteId = ref('')
const rowHeight = 104
const headingHeight = 32
const overscan = 5
const layout = computed(() => {
  let top = 0
  let previousDate = ''
  const rows = pageNotes.value.map(note => {
    const showDate = note.date !== previousDate
    const row = { note, top, showDate, bottom: top + rowHeight + (showDate ? headingHeight : 0) }
    top = row.bottom
    previousDate = note.date
    return row
  })
  return { rows, height: top }
})

function rowAt(offset: number) {
  const rows = layout.value.rows
  let start = 0, end = rows.length
  while (start < end) {
    const middle = Math.floor((start + end) / 2)
    if (rows[middle]!.bottom <= offset) start = middle + 1
    else end = middle
  }
  return start
}

const firstVisible = computed(() => Math.max(0, rowAt(scrollTop.value) - overscan))
const pastLastVisible = computed(() => rowAt(scrollTop.value + viewportHeight.value) + overscan + 1)
const visibleRows = computed(() => layout.value.rows.slice(firstVisible.value, pastLastVisible.value))
const topSpace = computed(() => visibleRows.value[0]?.top ?? 0)
const bottomSpace = computed(() => layout.value.height - (visibleRows.value.at(-1)?.bottom ?? layout.value.height))
const tabbableId = computed(() => activeNoteId.value || pageNotes.value[0]?.id)

watch(viewport, (element, _, onCleanup) => {
  scrollTop.value = element?.scrollTop ?? 0
  if (!element) return
  const measure = () => { viewportHeight.value = element.clientHeight }
  measure()
  const observer = new ResizeObserver(measure)
  observer.observe(element)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

function resetListScroll() {
  if (viewport.value) viewport.value.scrollTop = 0
  scrollTop.value = 0
  activeNoteId.value = ''
}

watch([query, type, account, category, period, from, to, minAmount, maxAmount, () => props.today], () => {
  page.value = 1
  resetListScroll()
})
watch(pageCount, count => { page.value = Math.min(page.value, count) })
watch(currentPage, resetListScroll)

function syncScroll() {
  const element = viewport.value
  if (!element) return
  scrollTop.value = element.scrollTop
  if (element.contains(document.activeElement) && !visibleRows.value.some(row => row.note.id === activeNoteId.value)) {
    element.focus({ preventScroll: true })
  }
}

async function navigateRows(event: KeyboardEvent) {
  if (!viewport.value || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const rows = layout.value.rows
  if (!rows.length) return
  event.preventDefault()
  const index = event.target === viewport.value ? -1 : rows.findIndex(row => row.note.id === activeNoteId.value)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1
    : index < 0 ? rowAt(scrollTop.value)
    : Math.max(0, Math.min(rows.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))
  const row = rows[next]
  if (!row) return
  const element = viewport.value
  if (row.top < element.scrollTop) element.scrollTop = row.top
  if (row.bottom > element.scrollTop + element.clientHeight) element.scrollTop = row.bottom - element.clientHeight
  scrollTop.value = element.scrollTop
  activeNoteId.value = row.note.id
  await nextTick()
  element.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
}
function categoryFor(note: MoneyNote) {
  return props.catalog[note.type].find(item => item.id === note.category) ?? { label: 'Kategori tidak tersedia', icon: 'category' }
}
const yesterday = computed(() => historyYesterday(props.today))
function dateLabel(date: string) {
  if (date === props.today) return t('Hari ini')
  if (date === yesterday.value) return t('Kemarin')
  return historyDateLabel(date)
}
function balanceText(note: MoneyNote) {
  const value = runningBalances.value.get(note.id)
  if (value == null) return '—'
  return (value < 0 ? '−' : '') + formatRupiah(Math.abs(value))
}
function noteAmountLabel(note: MoneyNote) {
  const kind = t(note.type === 'income' ? 'Pemasukan' : 'Pengeluaran')
  return kind + ' ' + formatRupiah(note.amount)
}
const detailDialog = ref<InstanceType<typeof BaseModal> | null>(null)
const receiptViewer = ref<InstanceType<typeof ReceiptViewer> | null>(null)
const detail = ref<MoneyNote | null>(null)
const confirmDelete = ref(false)
const deleteError = ref('')
const busy = ref(false)
const notice = ref('')
const pageNotice = ref('')
const stale = computed(() => {
  if (!detail.value) return false
  const latest = props.notes.find(note => note.id === detail.value?.id)
  return !latest || noteFingerprint(latest) !== noteFingerprint(detail.value)
})
let previousOverflow = ''
let previousScroll = 0
let returnFocus: HTMLElement | null = null
async function openDetail(note: MoneyNote) {
  detail.value = { ...note }
  confirmDelete.value = false; deleteError.value = ''; notice.value = ''
  previousScroll = window.scrollY
  returnFocus = document.activeElement as HTMLElement | null
  await nextTick()
  if (!detail.value || !detailDialog.value) return
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  detailDialog.value.showModal()
}
function closeDetail(restore = true) {
  receiptViewer.value?.close()
  if (detailDialog.value?.open) {
    detailDialog.value.close()
    document.body.style.overflow = previousOverflow
    if (restore) nextTick(() => {
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
      else viewport.value?.focus({ preventScroll: true })
      window.scrollTo({ top: previousScroll, behavior: 'instant' })
    })
  }
  detail.value = null
}
async function showDeleteConfirmation() {
  confirmDelete.value = true
  deleteError.value = ''
  notice.value = ''
  await nextTick()
  detailDialog.value?.querySelector('#history-delete-confirmation')?.scrollIntoView({ block: 'nearest' })
  detailDialog.value?.querySelector<HTMLButtonElement>('.detail-cancel-delete')?.focus({ preventScroll: true })
}
async function cancelDelete() {
  confirmDelete.value = false
  deleteError.value = ''
  await nextTick()
  detailDialog.value?.querySelector<HTMLButtonElement>('.detail-delete')?.focus({ preventScroll: true })
}
function afterUpdate(note: MoneyNote) {
  if (detail.value?.id === note.id) {
    detail.value = { ...note }; notice.value = 'Catatan berhasil diperbarui.'
    pageNotice.value = 'Catatan berhasil diperbarui.'
    confirmDelete.value = false; deleteError.value = ''
  }
}
async function deleteNote() {
  if (!detail.value || busy.value || stale.value || !props.ready) return
  busy.value = true; deleteError.value = ''
  const original = detail.value
  try {
    await props.remove(original)
    closeDetail()
    pageNotice.value = 'Catatan berhasil dihapus.'
    emit('deleted', original)
  } catch (error) {
    deleteError.value = error instanceof Error ? error.message : 'Catatan belum terhapus. Coba lagi.'
  } finally { busy.value = false }
}
function close() {
  closeFilterSheet(false)
  closeDetail(false)
}
onBeforeUnmount(close)
defineExpose({ afterUpdate, close })

function historyDateLabel(date: string) { return sourceHistoryDateLabel(date, locale.value) }
</script>

<template>
  <section class="history-page">
    <header class="history-heading"><div><div class="history-eyebrow-row"><p class="eyebrow">{{ t("Setiap catatan punya cerita") }}</p><div class="history-date-slot"><slot name="date" /></div></div><h2>{{ t("Riwayat") }}</h2><p class="history-heading__description">{{ t("Telusuri pemasukan dan pengeluaranmu, satu per satu.") }}</p></div></header>
    <slot name="notification" />
    <section class="history-filter-card" aria-labelledby="history-filter-title">
      <h3 id="history-filter-title" class="history-filter-title">
        <span class="history-filter-icon" aria-hidden="true"><i class="history-tune-icon"></i></span>{{ t('Filter transaksi') }}
      </h3>
      <div class="history-toolbar">
        <div class="field search-field">
          <label for="history-search">{{ t('Cari transaksi') }}</label>
          <div class="history-search-control">
            <span class="history-search-icon" aria-hidden="true"></span>
            <input id="history-search" ref="searchInput" v-model="query" type="search" :placeholder="t('Contoh: kemarin Rp85.000')" maxlength="120">
          </div>
        </div>
        <div class="field">
          <label for="history-period">{{ t('Periode riwayat') }}</label>
          <select id="history-period" v-model="period">
            <option v-for="(label, value) in periodLabels" :key="value" :value="value">{{ t(label) }}</option>
          </select>
        </div>
        <button
          ref="filterTrigger"
          class="secondary filter-toggle"
          type="button"
          :aria-expanded="phoneFilters ? filterSheetOpen : inlineFiltersOpen"
          :aria-controls="phoneFilters ? 'history-filter-sheet' : 'history-filters'"
          :aria-haspopup="phoneFilters ? 'dialog' : undefined"
          @click="toggleFilters"
        >
          <span class="history-tune-icon" aria-hidden="true"></span>{{ t('Filter') }}
          <span v-if="advancedFilters.length" class="filter-count">{{ advancedFilters.length }}</span>
        </button>
      </div>

      <div v-if="period === 'custom'" class="history-filter-pair date-range">
        <div class="field">
          <label for="history-from">{{ t('Dari tanggal') }}</label>
          <input id="history-from" v-model="from" type="date" min="1900-01-01" :max="today" :aria-invalid="!rangeValid" :aria-describedby="!rangeValid ? 'history-date-error' : undefined">
        </div>
        <div class="field">
          <label for="history-to">{{ t('Sampai tanggal') }}</label>
          <input id="history-to" v-model="to" type="date" min="1900-01-01" :max="today" :aria-invalid="!rangeValid" :aria-describedby="!rangeValid ? 'history-date-error' : undefined">
        </div>
        <p v-if="!rangeValid" id="history-date-error" class="history-filter-error" role="alert">{{ t(dateRangeError) }}</p>
      </div>

      <BaseModal
        id="history-filter-sheet"
        ref="filterSheet"
        class="form-editor history-filter-sheet"
        aria-labelledby="history-filter-sheet-title"
        @keydown.esc.prevent="closeFilterSheet()"
      >
        <header class="history-filter-sheet-header">
          <h2 id="history-filter-sheet-title">{{ t('Filter transaksi') }}</h2>
          <button class="secondary history-filter-close" type="button" :aria-label="t('Tutup filter transaksi')" autofocus @click="closeFilterSheet()">
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div id="history-filter-sheet-fields" class="form-editor__fields" />
        <footer class="form-editor__footer">
          <div class="form-editor__footer-actions">
            <button class="secondary" type="button" @click="resetFilters">{{ t('Reset Filter') }}</button>
            <button class="primary" type="button" :disabled="!amountRangeValid || (listLoading && !error)" @click="closeFilterSheet()">
              <span aria-live="polite">{{ sheetResultsLabel }}</span>
            </button>
          </div>
        </footer>
      </BaseModal>

      <div class="history-filter-inline" :class="{ 'filters-open': inlineFiltersOpen }">
        <Teleport to="#history-filter-sheet-fields" :disabled="!filterSheetOpen">
          <div id="history-filters" class="history-filters">
            <div class="history-filter-group">
              <div class="field">
                <label for="history-type">{{ t('Jenis transaksi') }}</label>
                <select id="history-type" v-model="type">
                  <option value="">{{ t('Semua jenis') }}</option>
                  <option value="expense">{{ t('Pengeluaran') }}</option>
                  <option value="income">{{ t('Pemasukan') }}</option>
                </select>
              </div>
              <div class="field">
                <label for="history-account">{{ t('Dompet') }}</label>
                <select id="history-account" v-model="account">
                  <option value="">{{ t('Semua dompet') }}</option>
                  <option v-for="item in noteAccounts" :key="item.id" :value="item.id">{{ t(item.label) }}</option>
                </select>
              </div>
              <div class="field">
                <label for="history-category">{{ t('Kategori transaksi') }}</label>
                <select id="history-category" v-model="category">
                  <option value="">{{ t('Semua kategori') }}</option>
                  <option v-for="item in categoryOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
                </select>
              </div>
            </div>
            <fieldset class="history-amount-range">
              <legend>{{ t('Rentang nominal') }}</legend>
              <div class="history-filter-pair">
                <div class="field">
                  <label for="history-min-amount">{{ t('Nominal minimum (Rp)') }}</label>
                  <RupiahInput id="history-min-amount" v-model="minAmount" class="history-amount-filter" placeholder="0" :aria-invalid="!amountRangeValid" :aria-describedby="!amountRangeValid ? 'history-amount-error' : undefined" />
                </div>
                <div class="field">
                  <label for="history-max-amount">{{ t('Nominal maksimum (Rp)') }}</label>
                  <RupiahInput id="history-max-amount" v-model="maxAmount" class="history-amount-filter" :placeholder="t('Tanpa batas')" :aria-invalid="!amountRangeValid" :aria-describedby="!amountRangeValid ? 'history-amount-error' : undefined" />
                </div>
              </div>
              <p v-if="filterSheetOpen && !amountRangeValid" id="history-amount-error" class="history-filter-error" role="alert">{{ t(amountRangeError) }}</p>
            </fieldset>
          </div>
        </Teleport>
      </div>
      <p v-if="!filterSheetOpen && !amountRangeValid" id="history-amount-error" class="history-filter-error" role="alert">{{ t(amountRangeError) }}</p>

      <div v-if="activeFilters.length" class="active-filters">
        <div ref="filterChips" class="history-filter-chips" role="group" :aria-label="t('Filter aktif')">
          <button v-for="filter in activeFilters" :key="filter.key" type="button" class="filter-chip" :aria-label="t('Hapus filter ') + filter.label" @click="clearFilter(filter.key)">
            {{ filter.label }}<span aria-hidden="true">&times;</span>
          </button>
        </div>
        <button class="text-button" type="button" @click="resetFromCard">{{ t('Reset Filter') }}</button>
      </div>
    </section>
    <p v-if="pageNotice" class="success" role="status">{{ t(pageNotice) }}</p>
    <p v-if="error" class="error" role="alert">{{ t(error) }}</p>
    <template v-else-if="ready && rangeValid && amountRangeValid">
      <HistorySummaryBanner
        :label="t(bannerLabels[period])"
        :amount="totals.income + totals.expense"
        :count="filtered.length"
        @download="downloadCsv"
      />
      <div class="history-summary" :aria-label="t('Ringkasan riwayat')">
        <article>
          <i class="summary-icon material-symbols-outlined" aria-hidden="true">account_balance_wallet</i>
          <span class="summary-label">{{ t("Saldo Nyata") }}</span>
          <strong :class="{ negative: totalBalance < 0 }">{{ formatRupiah(totalBalance) }}</strong>
          <small>{{ t("Total semua dompet, termasuk tabungan") }}</small>
        </article>
        <article class="income">
          <i class="summary-icon material-symbols-outlined" aria-hidden="true">south_west</i>
          <span class="summary-label">{{ t("Pemasukan") }}</span>
          <strong>{{ formatRupiah(totals.income) }}</strong>
          <small>{{ t("Total uang masuk sesuai periode dan filter") }}</small>
        </article>
        <article class="summary-expense">
          <i class="summary-icon material-symbols-outlined" aria-hidden="true">north_east</i>
          <span class="summary-label">{{ t("Pengeluaran") }}</span>
          <strong>{{ formatRupiah(totals.expense) }}</strong>
          <small>{{ t("Total uang keluar sesuai periode dan filter") }}</small>
        </article>
      </div>
      <p class="summary-caption">{{ t("Saldo pada setiap catatan menunjukkan saldo dompet setelah transaksi tersebut.") }}</p>
    </template>
    <section v-if="!error && (!ready || (rangeValid && amountRangeValid))" class="history-transactions">
      <header class="list-heading">
        <h3 id="history-transactions-title">
          <span class="material-symbols-outlined" aria-hidden="true">list_alt</span>
          {{ t("Daftar transaksi") }}
        </h3>
        <HistoryReloadButton />
      </header>
      <div class="history-list-body" :class="{ 'history-list-body--loading': listLoading }">
        <div
          v-if="ready && filtered.length"
          :inert="listLoading"
          ref="viewport"
          class="history-viewport"
          :class="{ 'history-viewport--paged': pageCount > 1 }"
          role="region"
          aria-labelledby="history-transactions-title"
          aria-describedby="history-keyboard-hint"
          :tabindex="visibleRows.some(row => row.note.id === tabbableId) ? -1 : 0"
          @scroll.passive="syncScroll"
          @keydown="navigateRows"
        >
          <p id="history-keyboard-hint" class="sr-only">{{ t("Gunakan tombol panah atas dan bawah untuk berpindah catatan. Home dan End menuju catatan pertama dan terakhir di halaman ini.") }}</p>
          <ul class="history-list">
            <li v-if="topSpace" aria-hidden="true" :style="{ height: topSpace + 'px' }" />
            <li v-for="{ note, showDate } in visibleRows" :key="note.id">
              <h4 v-if="showDate" class="history-day" :style="{ height: headingHeight + 'px' }">
                <span class="material-symbols-outlined" aria-hidden="true">calendar_today</span>
                {{ dateLabel(note.date) }}
              </h4>
              <button
                class="history-row"
                :style="{ height: rowHeight + 'px' }"
                :tabindex="note.id === tabbableId ? 0 : -1"
                :aria-label="t('Lihat transaksi ') + (note.description || categoryLabel(categoryFor(note))) + ', ' + historyDateLabel(note.date) + ', ' + noteAmountLabel(note) + t(', Saldo ') + balanceText(note) + (note.receipt ? t(', ada struk') : '')"
                aria-describedby="history-keyboard-hint"
                @focus="activeNoteId = note.id"
                @click="openDetail(note)"
              >
                <span class="transaction-icon material-symbols-outlined" aria-hidden="true">{{ categoryFor(note).icon }}</span>
                <span class="transaction-copy">
                  <strong>{{ note.description || categoryLabel(categoryFor(note)) }}</strong>
                  <span>{{ categoryLabel(categoryFor(note)) }} &middot; {{ t(noteAccounts.find(item => item.id === note.account)?.label) }}</span>
                </span>
                <span class="transaction-values">
                  <span class="transaction-amount" :class="{ income: note.type === 'income' }">{{ note.type === 'income' ? '+' : '−' }}{{ formatRupiah(note.amount) }}</span>
                  <span class="transaction-balance">{{ t("Saldo") }} {{ balanceText(note) }}</span>
                </span>
                <span class="transaction-actions" aria-hidden="true">
                  <span v-if="note.receipt" class="receipt-label material-symbols-outlined" :title="t('Ada struk')">attach_file</span>
                  <span class="row-arrow material-symbols-outlined">chevron_right</span>
                </span>
              </button>
            </li>
            <li v-if="bottomSpace" aria-hidden="true" :style="{ height: bottomSpace + 'px' }" />
          </ul>
        </div>
        <div v-else-if="!listLoading" class="history-empty"><span class="material-symbols-outlined" aria-hidden="true">{{ notes.length ? 'search_off' : 'history' }}</span><h3>{{ notes.length ? t('Tidak ada transaksi yang cocok') : t('Belum ada riwayat') }}</h3><p>{{ notes.length ? t('Coba periode lain atau reset filter untuk melihat catatanmu.') : t('Mulai dari satu catatan pemasukan atau pengeluaran.') }}</p><button v-if="notes.length" class="secondary" @click="resetFilters">{{ t("Reset Filter") }}</button><button v-else class="primary" @click="emit('add')">{{ t("Tambah Catatan") }}</button></div>
        <div v-if="listLoading" class="history-list-loading" role="status">
          <span class="history-spinner" aria-hidden="true" />
          {{ t('Memuat riwayat...') }}
        </div>
      </div>
      <NumberedPagination
        v-if="ready && filtered.length"
        class="history-pagination"
        :inert="listLoading"
        show-numbers-on-mobile
        :page="currentPage"
        :page-count="pageCount"
        :page-size="pageSize"
        :total="filtered.length"
        item-label=""
        @change="page = $event"
      />
    </section>
    <BaseModal ref="detailDialog" class="history-detail" aria-labelledby="history-detail-title">
      <template v-if="detail">
        <header class="detail-header">
          <h2 id="history-detail-title">{{ t("Detail Transaksi") }}</h2>
          <button class="icon-button" type="button" :aria-label="t('Tutup detail transaksi')" autofocus @click="closeDetail()"><span aria-hidden="true">×</span></button>
        </header>
        <div class="detail-content">
          <div class="detail-summary">
            <span class="detail-icon" aria-hidden="true">{{ detail.type === 'income' ? '↙' : '↗' }}</span>
            <div class="detail-summary-copy">
              <p class="detail-kind">{{ detail.type === 'income' ? t('Pemasukan') : t('Pengeluaran') }}</p>
              <p class="detail-amount">{{ detail.type === 'income' ? '+' : '\u2212' }}{{ formatRupiah(detail.amount) }}</p>
            </div>
          </div>
          <dl class="detail-facts">
            <div><dt>{{ t("Kategori") }}</dt><dd>{{ categoryLabel(categoryFor(detail)) }}</dd></div>
            <div><dt>{{ detail.type === 'income' ? t('Masuk ke') : t('Bayar dari') }}</dt><dd>{{ t(noteAccounts.find(item => item.id === detail?.account)?.label) }}</dd></div>
            <div><dt>{{ t("Tanggal") }}</dt><dd>{{ historyDateLabel(detail.date) }}</dd></div>
            <div class="detail-balance"><dt>{{ t("Saldo setelah transaksi") }}</dt><dd>{{ balanceText(detail) }}</dd></div>
            <div class="detail-description"><dt>{{ t("Keterangan") }}</dt><dd>{{ detail.description || t('Tanpa keterangan') }}</dd></div>
          </dl>
          <button v-if="detail.receipt" class="receipt-button" type="button" @click="receiptViewer?.open(detail.receipt)">
            <img v-if="detail.receipt.dataUrl" :src="detail.receipt.dataUrl" alt="">
            <span>{{ t("Lihat struk") }}</span>
            <span class="receipt-arrow" aria-hidden="true">›</span>
          </button>
          <div v-if="confirmDelete" id="history-delete-confirmation" class="delete-confirmation">
            <h3>{{ t("Hapus catatan ini?") }}</h3>
            <p>{{ t("Saldo dompet dan anggaran akan dihitung ulang. Catatan dan struknya akan dihapus.") }}</p>
          </div>
        </div>
        <footer class="detail-footer">
          <p v-if="notice" class="success" role="status">{{ t(notice) }}</p>
          <p v-if="stale" class="error" role="alert">{{ t("Catatan sudah berubah atau dihapus. Tutup detail lalu buka kembali dari daftar terbaru.") }}</p>
          <p v-if="deleteError" class="error" role="alert">{{ t(deleteError) }}</p>
          <div v-if="confirmDelete" class="detail-actions">
            <button class="secondary detail-cancel-delete" type="button" :disabled="busy" @click="cancelDelete">{{ t("Batal hapus") }}</button>
            <button class="danger-button" type="button" aria-describedby="history-delete-confirmation" :disabled="busy || stale || !ready" @click="deleteNote">{{ busy ? t('Menghapus...') : t('Ya, Hapus Catatan') }}</button>
          </div>
          <div v-else class="detail-actions">
            <button class="secondary danger-text detail-delete" type="button" :disabled="stale || !ready" @click="showDeleteConfirmation">{{ t("Hapus Catatan") }}</button>
            <button class="primary" type="button" :disabled="stale || !ready" @click="emit('edit', detail)">{{ t("Ubah Catatan") }}</button>
          </div>
        </footer>
      </template>
    </BaseModal>
    <ReceiptViewer ref="receiptViewer" />
  </section>
</template>

<style scoped>
.history-page { color: var(--ink); }
h2, h3, h4, p { margin: 0; }
button, input, select { font: inherit; }
button { cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.history-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.7rem; }
.history-heading > div { width: 100%; min-width: 0; }
.history-eyebrow-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; flex-wrap: nowrap; }
.history-eyebrow-row .eyebrow { white-space: nowrap; }
.history-date-slot { flex: 0 0 auto; }
.heading-title-row { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.history-heading h2 { margin: .35rem 0 .6rem; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.04em; }
.history-heading p { color: var(--muted); font-size: .85rem; line-height: 1.6; }
.history-heading .eyebrow { color: var(--teal); font-size: .7rem; font-weight: 800; letter-spacing: .04em; }
.history-filter-card { padding: 1.25rem 1.5rem; border: 1px solid var(--line); border-radius: 1.25rem; background: var(--surface); box-shadow: 0 .5rem 1.6rem color-mix(in srgb, var(--teal-dark) 7%, transparent); }
.history-filter-title { display: flex; align-items: center; gap: .65rem; margin-bottom: 1rem; font-size: 1.05rem; font-weight: 850; }
.history-filter-icon { display: grid; width: 2.25rem; height: 2.25rem; place-items: center; border-radius: .7rem; background: var(--teal-soft); color: var(--teal-dark); }
.history-tune-icon { position: relative; flex: none; display: block; width: 1rem; height: .75rem; border-block: 1px solid currentColor; }
.history-tune-icon::before { content: ''; position: absolute; inset: calc(50% - .5px) 0 auto; border-top: 1px solid currentColor; }
.history-tune-icon::after { content: ''; position: absolute; top: -3px; left: 3px; width: 5px; height: 5px; border-radius: 50%; background: currentColor; box-shadow: 5px 5px currentColor, 0 10px currentColor; }
.history-toolbar { display: grid; grid-template-columns: minmax(0, 2.3fr) minmax(0, 1fr); gap: .85rem; align-items: end; }
.field { display: grid; gap: .35rem; min-width: 0; }
.field label { color: var(--ink); font-size: .75rem; font-weight: 750; }
.field :is(input, select) { box-sizing: border-box; width: 100%; min-width: 0; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--field-border, var(--line)); border-radius: .65rem; background: var(--surface); color: var(--ink); font-size: .8125rem; }
.field select { text-overflow: ellipsis; }
.field input[aria-invalid='true'] { border-color: var(--danger); }
.history-search-control { position: relative; }
.history-search-icon { position: absolute; inset: 50% auto auto .85rem; width: .72rem; height: .72rem; transform: translateY(-60%); border: 1.5px solid currentColor; border-radius: 50%; color: var(--teal-dark); pointer-events: none; }
.history-search-icon::after { content: ''; position: absolute; right: -.27rem; bottom: -.15rem; width: .32rem; border-top: 1.5px solid currentColor; transform: rotate(45deg); }
.history-search-control input { padding-inline-start: 2.3rem; font-size: .75rem; }
.history-filter-pair, .history-filter-group { display: grid; gap: .8rem; }
.history-filter-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.history-filter-group { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.date-range { margin-top: .8rem; }
.history-filter-inline .history-filters { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--line); }
.history-filters { display: grid; gap: .8rem; }
.history-amount-range { min-width: 0; margin: 0; padding: .55rem .8rem .8rem; border: 1px solid var(--line); border-radius: .85rem; background: color-mix(in srgb, var(--teal-soft) 55%, var(--surface)); }
.history-amount-range legend { padding-inline: .3rem; color: var(--teal-dark); font-size: .8rem; font-weight: 800; }
.history-amount-filter :deep(.rupiah-entry), .history-amount-filter :deep(input) { font-size: .8125rem; }
.history-amount-filter :deep(.rupiah-entry) { box-sizing: border-box; min-height: 2.75rem; border-radius: .65rem; }
.history-amount-filter :deep(.rupiah-entry:not(.rupiah-entry--invalid)) { border-color: var(--field-border, var(--line)); }
.history-amount-filter :deep(.rupiah-entry:has(input[aria-invalid='true'])) { border-color: var(--danger); }
.history-amount-filter :deep(.rupiah-prefix) { color: var(--teal-dark); font-weight: 800; }
.history-filter-card .history-amount-filter :deep(.rupiah-entry input) { border: 0; background: transparent; }
.history-filter-error { grid-column: 1 / -1; color: var(--danger); font-size: .8rem; line-height: 1.45; overflow-wrap: anywhere; }
.history-amount-range > .history-filter-error, .history-filter-card > .history-filter-error { margin-top: .55rem; }
.primary, .secondary, .danger-button { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; padding: .65rem 1rem; border-radius: .65rem; font-size: .8rem; font-weight: 800; }
.primary { color: white; background: #006a61; border: 1px solid #006a61; }
.secondary { color: var(--ink); background: var(--surface); border: 1px solid var(--line); }
.filter-toggle { display: none; border-color: var(--field-border, var(--line)); color: var(--teal-dark); background: var(--teal-soft); }
.filter-count { display: grid; place-items: center; min-width: 1.2rem; height: 1.2rem; padding-inline: .2rem; border-radius: 999px; background: var(--teal-dark); color: var(--surface); font-size: .7rem; }
.active-filters { display: flex; justify-content: space-between; align-items: center; gap: .5rem; margin-top: .9rem; }
.history-filter-chips { display: flex; flex-wrap: wrap; gap: .4rem; min-width: 0; }
.filter-chip { display: inline-flex; align-items: center; gap: .4rem; max-width: 100%; min-height: 2rem; padding: .3rem .65rem; border: 1px solid var(--line); border-radius: 999px; background: var(--teal-soft); color: var(--teal-dark); font-size: .75rem; font-weight: 750; overflow-wrap: anywhere; }
.filter-chip:hover { border-color: var(--teal); }
.filter-chip span { font-size: 1rem; }
.text-button { min-height: 2.75rem; flex: none; border: 0; padding: .25rem .4rem; border-radius: .4rem; color: var(--teal-dark); background: transparent; font-size: .75rem; font-weight: 800; }
.text-button:hover { text-decoration: underline; }
.history-filter-card .history-filter-sheet[open] { --modal-gutter: 0px; height: fit-content; margin: auto 0 0; border-bottom: 0; border-radius: 1.25rem 1.25rem 0 0; }
.history-filter-sheet-header { display: flex; flex: none; justify-content: space-between; align-items: center; gap: .65rem; padding: .7rem 1.1rem; border-bottom: 1px solid var(--line); }
.history-filter-sheet-header h2 { font-size: 1.05rem; }
.history-filter-close { width: 2.75rem; padding: 0; background: var(--teal-soft); color: var(--teal-dark); font-size: 1.45rem; }
.history-filter-sheet .form-editor__fields { scrollbar-gutter: auto; }
.history-filter-sheet .form-editor__footer-actions { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); }
:global(body:has(.history-filter-sheet[open])) { overflow: hidden; }
.history-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}
.history-summary article { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; align-content: start; column-gap: .45rem; padding: 1.3rem; border: 1px solid var(--line); border-radius: 1rem; background-color: var(--surface); min-width: 0; }
.summary-label { color: var(--muted); font-size: .75rem; font-weight: 700; overflow-wrap: anywhere; }
.summary-icon { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: .6rem; color: #6943b5; background: color-mix(in srgb, currentColor 12%, var(--surface)); font-size: 1.1rem; }
.income .summary-icon { color: var(--teal); }
.summary-expense .summary-icon { color: var(--danger); }
html.theme-dark .history-summary article:first-child .summary-icon { color: #c7adff; }
.history-summary strong { grid-column: 1 / -1; margin-top: .6rem; font-size: clamp(1.1rem, 2vw, 1.7rem); letter-spacing: -.04em; overflow-wrap: anywhere; }
.history-summary small { grid-column: 1 / -1; color: var(--muted); margin-top: .3rem; font-size: .65rem; }
.summary-caption { margin-top: .7rem; color: var(--muted); font-size: .7rem; line-height: 1.6; }
.income { color: var(--teal); }
.negative, .error, .danger-text { color: var(--danger); }
.error { margin: 1rem 0; font-size: .8rem; line-height: 1.6; }
.success { margin-top: 1rem; color: var(--teal); font-size: .8rem; }
.receipt-arrow { font-size: 1.5rem; line-height: 1; }
.receipt-button { display: flex; align-items: center; gap: .625rem; width: 100%; min-height: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--line); border-radius: .75rem; background: var(--canvas); color: var(--teal); text-align: start; font-size: .8125rem; font-weight: 800; }
.receipt-button:hover { border-color: var(--teal); background: var(--teal-soft); }
.receipt-button img { width: 2.5rem; height: 2.5rem; flex: none; object-fit: cover; border-radius: .4rem; }
.receipt-arrow { margin-inline-start: auto; }
.detail-footer { flex: none; padding: .625rem var(--card-padding); border-top: 1px solid var(--line); background: var(--surface); }
.detail-footer :is(.success, .error) { margin: 0 0 .5rem; overflow-wrap: anywhere; }
.detail-footer .detail-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .5rem; margin: 0; }
.danger-button { color: white; background: #ba1a1a; border: 1px solid #ba1a1a; }
.delete-confirmation { padding: .75rem; border: 1px solid color-mix(in srgb, var(--danger) 45%, var(--line)); border-radius: .8rem; background: color-mix(in srgb, var(--danger) 8%, var(--surface)); }
.delete-confirmation h3 { font-size: .9rem; }
.delete-confirmation p { margin-top: .6rem; color: var(--muted); font-size: .78rem; line-height: 1.6; overflow-wrap: anywhere; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
html.theme-dark :is(input, select) { color-scheme: dark; }
html.theme-dark :is(.income, .transaction-icon, .text-button, .success, .receipt-button), html.theme-dark .history-heading .eyebrow { color: var(--teal); }
@media (width < 48rem) {
  .history-summary {
    --space-content: .65rem;
    grid-template-columns: minmax(0, 1fr);
  }
  .history-summary strong { font-size: 1.25rem; }
}
@media (width < 64rem) {
  .history-toolbar { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto; }
  .filter-toggle { display: inline-flex; }
  .history-filter-inline:not(.filters-open) { display: none; }
}
@media (max-width: 640px) {
  .history-heading { align-items: flex-start; flex-direction: column; }
  .history-eyebrow-row { gap: .35rem; }
  .history-heading .eyebrow { font-size: .58rem; letter-spacing: 0; }
  .history-heading .history-heading__description { font-size: .75rem; }
  .history-filter-card { padding: .9rem; border-radius: 1rem; }
  .history-filter-title { margin-bottom: .7rem; font-size: .95rem; }
  .history-toolbar { grid-template-columns: minmax(0, 1fr) auto; gap: .6rem; }
  .search-field { grid-column: 1 / -1; }
  .history-search-control input { font-size: .8125rem; }
  .history-filter-inline { display: none; }
  .history-filter-group { grid-template-columns: minmax(0, 1fr); gap: .65rem; }
  .history-filter-pair { gap: .6rem; }
  .history-amount-range { padding-inline: .65rem; }
  .history-amount-range .history-filter-pair { grid-template-columns: minmax(0, 1fr); }
  .active-filters { flex-wrap: wrap; gap: .25rem .6rem; margin-top: .7rem; }
  .filter-chip { min-height: 2.75rem; }
  .detail-footer { padding-bottom: max(.625rem, env(safe-area-inset-bottom)); }
  .detail-footer .detail-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .detail-actions button { padding-inline: .5rem; }
}
@media (width < 360px) {
  .date-range { grid-template-columns: minmax(0, 1fr); }
}
</style>

