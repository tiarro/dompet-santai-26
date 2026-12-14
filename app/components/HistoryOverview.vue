<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import NumberedPagination from './NumberedPagination.vue'
import HistorySummaryBanner from './HistorySummaryBanner.vue'
import {
  createHistoryIndex, filterHistoryIndex, historyCsvFilename, historyDateLabel as sourceHistoryDateLabel, historyRange,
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
const { online, loading, saving, refresh } = useCloudFinance()
const period = ref<HistoryPeriod>('this-month')
const query = ref('')
const type = ref<NoteType | ''>('')
const account = ref('')
const category = ref('')
const from = ref(props.today.slice(0, 7) + '-01')
const to = ref(props.today)
const filtersOpen = ref(false)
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
const pageSize = 20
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
const activeFilters = computed(() => [
  ...(period.value !== 'this-month' ? [{ key: 'period', label: t(periodLabels[period.value]) + (period.value === 'custom' ? ': ' + from.value + ' - ' + to.value : '') }] : []),
  ...(query.value ? [{ key: 'query', label: t('Cari: ') + query.value }] : []),
  ...(minAmount.value.trim() ? [{ key: 'min', label: t('Minimal ') + minAmount.value.trim() }] : []),
  ...(maxAmount.value.trim() ? [{ key: 'max', label: t('Maksimal ') + maxAmount.value.trim() }] : []),
  ...(type.value ? [{ key: 'type', label: t(type.value === 'expense' ? 'Pengeluaran' : 'Pemasukan') }] : []),
  ...(account.value ? [{ key: 'account', label: t(noteAccounts.find(item => item.id === account.value)?.label ?? account.value) }] : []),
  ...(category.value ? [{ key: 'category', label: categoryOptions.value.find(item => item.value === category.value)?.label ?? category.value }] : []),
])
function clearFilter(key: string) {
  if (key === 'period') period.value = 'this-month'
  if (key === 'query') query.value = ''
  if (key === 'min') minAmount.value = ''
  if (key === 'max') maxAmount.value = ''
  if (key === 'type') type.value = ''
  if (key === 'account') account.value = ''
  if (key === 'category') category.value = ''
}
function resetFilters() {
  period.value = 'this-month'; query.value = ''; type.value = ''; account.value = ''; category.value = ''
  minAmount.value = ''; maxAmount.value = ''
  from.value = props.today.slice(0, 7) + '-01'; to.value = props.today
}
watch(type, () => {
  if (category.value && !categoryOptions.value.some(item => item.value === category.value)) category.value = ''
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
onBeforeUnmount(() => closeDetail(false))
defineExpose({ afterUpdate, close: () => closeDetail(false) })

function historyDateLabel(date: string) { return sourceHistoryDateLabel(date, locale.value) }
</script>

<template>
  <section class="history-page">
    <header class="history-heading"><div><div class="history-eyebrow-row"><p class="eyebrow">{{ t("Setiap catatan punya cerita") }}</p><div class="history-date-slot"><slot name="date" /></div></div><h2>{{ t("Riwayat") }}</h2><p>{{ t("Telusuri pemasukan dan pengeluaranmu, satu per satu.") }}</p></div></header>
    <slot name="notification" />
    <div class="history-toolbar">
      <div class="field period-field"><label for="history-period">{{ t("Periode riwayat") }}</label><select id="history-period" v-model="period"><option v-for="(label, value) in periodLabels" :key="value" :value="value">{{ t(label) }}</option></select></div>
      <div class="field search-field"><label for="history-search">{{ t("Cari transaksi") }}</label><input id="history-search" v-model="query" type="search" :placeholder="t('Contoh: kemarin Rp85.000')" maxlength="120"></div>
      <button class="secondary filter-toggle" :aria-expanded="filtersOpen" aria-controls="history-filters" @click="filtersOpen = !filtersOpen"><span class="material-symbols-outlined" aria-hidden="true">tune</span>{{ t("Filter") }}<span v-if="type || account || category || minAmount || maxAmount" class="filter-dot" /></button>
    </div>
    <div v-if="period === 'custom'" class="date-range"><div class="field"><label for="history-from">{{ t("Dari tanggal") }}</label><input id="history-from" v-model="from" type="date" min="1900-01-01" :max="today"></div><div class="field"><label for="history-to">{{ t("Sampai tanggal") }}</label><input id="history-to" v-model="to" type="date" min="1900-01-01" :max="today"></div></div>
    <div id="history-filters" class="history-filters" :class="{ 'filters-open': filtersOpen }">
      <div class="field"><label for="history-type">{{ t("Jenis transaksi") }}</label><select id="history-type" v-model="type"><option value="">{{ t("Semua jenis") }}</option><option value="expense">{{ t("Pengeluaran") }}</option><option value="income">{{ t("Pemasukan") }}</option></select></div>
      <div class="field"><label for="history-account">{{ t("Dompet") }}</label><select id="history-account" v-model="account"><option value="">{{ t("Semua dompet") }}</option><option v-for="item in noteAccounts" :key="item.id" :value="item.id">{{ t(item.label) }}</option></select></div>
      <div class="field"><label for="history-category">{{ t("Kategori transaksi") }}</label><select id="history-category" v-model="category"><option value="">{{ t("Semua kategori") }}</option><option v-for="item in categoryOptions" :key="item.value" :value="item.value">{{ item.label }}</option></select></div>
      <div class="field"><label for="history-min-amount">{{ t("Nominal minimum (Rp)") }}</label><RupiahInput id="history-min-amount" v-model="minAmount" placeholder="0" /></div>
      <div class="field"><label for="history-max-amount">{{ t("Nominal maksimum (Rp)") }}</label><RupiahInput id="history-max-amount" v-model="maxAmount" :placeholder="t('Tanpa batas')" /></div>
    </div>
    <div v-if="activeFilters.length" class="active-filters" :aria-label="t('Filter aktif')"><button v-for="filter in activeFilters" :key="filter.key" class="filter-chip" :aria-label="t('Hapus filter ') + filter.label" @click="clearFilter(filter.key)">{{ filter.label }}<span aria-hidden="true">&times;</span></button><button class="text-button" @click="resetFilters">{{ t("Reset Filter") }}</button></div>
    <p v-if="pageNotice" class="success" role="status">{{ t(pageNotice) }}</p>
    <p v-if="error" class="error" role="alert">{{ t(error) }}</p>
    <p v-else-if="!ready" role="status">{{ t("Memuat riwayat...") }}</p>
    <p v-else-if="!rangeValid" class="error" role="alert">{{ t("Pilih rentang tanggal yang valid sampai hari ini. Tanggal awal harus sebelum atau sama dengan tanggal akhir.") }}</p>
    <p v-else-if="!amountRangeValid" class="error" role="alert">{{ t("Masukkan nominal rupiah bulat yang valid. Nominal minimum harus lebih kecil atau sama dengan maksimum.") }}</p>
    <template v-else>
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
        </article>
        <article class="summary-expense">
          <i class="summary-icon material-symbols-outlined" aria-hidden="true">north_east</i>
          <span class="summary-label">{{ t("Pengeluaran") }}</span>
          <strong>{{ formatRupiah(totals.expense) }}</strong>
        </article>
      </div>
      <p class="summary-caption">{{ t("Pemasukan dan pengeluaran mengikuti filter aktif. Saldo pada setiap catatan menunjukkan saldo dompet setelah transaksi tersebut.") }}</p>
      <div class="list-heading">
        <h3>{{ t("Daftar transaksi") }}</h3>
        <button v-if="online" type="button" class="secondary reload-history" :disabled="loading || saving" @click="refresh()">
          <span class="material-symbols-outlined" aria-hidden="true">refresh</span>{{ loading ? t('Memuat ulang…') : 'Muat ulang riwayat' }}
        </button>
      </div>
      <div
        v-if="filtered.length"
        ref="viewport"
        class="history-viewport"
        :class="{ 'history-viewport--paged': pageCount > 1 }"
        role="region"
        :aria-label="t('Daftar transaksi')"
        aria-describedby="history-keyboard-hint"
        :tabindex="visibleRows.some(row => row.note.id === tabbableId) ? -1 : 0"
        @scroll.passive="syncScroll"
        @keydown="navigateRows"
      >
        <p id="history-keyboard-hint" class="sr-only">{{ t("Gunakan tombol panah atas dan bawah untuk berpindah catatan. Home dan End menuju catatan pertama dan terakhir di halaman ini.") }}</p>
        <ul class="history-list">
          <li v-if="topSpace" aria-hidden="true" :style="{ height: topSpace + 'px' }" />
          <li v-for="{ note, showDate } in visibleRows" :key="note.id">
            <h4 v-if="showDate" class="history-day" :style="{ height: headingHeight + 'px' }">{{ dateLabel(note.date) }}</h4>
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
              <span v-if="note.receipt" class="receipt-label material-symbols-outlined" :title="t('Ada struk')" :aria-label="t('Ada struk')">attach_file</span>
              <span class="row-arrow material-symbols-outlined" aria-hidden="true">chevron_right</span>
            </button>
          </li>
          <li v-if="bottomSpace" aria-hidden="true" :style="{ height: bottomSpace + 'px' }" />
        </ul>
      </div>
      <div v-else class="history-empty"><span class="material-symbols-outlined" aria-hidden="true">{{ notes.length ? 'search_off' : 'history' }}</span><h3>{{ notes.length ? t('Tidak ada transaksi yang cocok') : t('Belum ada riwayat') }}</h3><p>{{ notes.length ? t('Coba periode lain atau reset filter untuk melihat catatanmu.') : t('Mulai dari satu catatan pemasukan atau pengeluaran.') }}</p><button v-if="notes.length" class="secondary" @click="resetFilters">{{ t("Reset Filter") }}</button><button v-else class="primary" @click="emit('add')">{{ t("Tambah Catatan") }}</button></div>
      <NumberedPagination
        v-if="filtered.length"
        :page="currentPage"
        :page-count="pageCount"
        :page-size="pageSize"
        :total="filtered.length"
        @change="page = $event"
      />
    </template>
    <BaseModal ref="detailDialog" class="history-detail" :aria-label="t('Detail Transaksi')">
      <template v-if="detail">
        <header class="detail-header"><h2>{{ t("Detail Transaksi") }}</h2><button class="icon-button" :aria-label="t('Tutup detail transaksi')" autofocus @click="closeDetail()"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></header>
        <p class="detail-kind">{{ detail.type === 'income' ? t('Pemasukan') : t('Pengeluaran') }}</p>
        <p class="detail-amount" :class="{ income: detail.type === 'income' }">{{ detail.type === 'income' ? '+' : '\u2212' }}{{ formatRupiah(detail.amount) }}</p>
        <dl><div><dt>{{ t("Kategori") }}</dt><dd>{{ categoryLabel(categoryFor(detail)) }}</dd></div><div><dt>{{ detail.type === 'income' ? t('Masuk ke') : t('Bayar dari') }}</dt><dd>{{ t(noteAccounts.find(item => item.id === detail?.account)?.label) }}</dd></div><div><dt>{{ t("Tanggal") }}</dt><dd>{{ historyDateLabel(detail.date) }}</dd></div><div><dt>{{ t("Keterangan") }}</dt><dd>{{ detail.description || t('Tanpa keterangan') }}</dd></div><div><dt>{{ t("Saldo setelah transaksi") }}</dt><dd>{{ balanceText(detail) }}</dd></div></dl>
        <button v-if="detail.receipt" class="receipt-button" @click="receiptViewer?.open(detail.receipt)"><img v-if="detail.receipt.dataUrl" :src="detail.receipt.dataUrl" :alt="t('Foto struk transaksi')"><span><span class="material-symbols-outlined" aria-hidden="true">zoom_in</span>{{ t("Lihat struk") }}</span></button>
        <p v-if="notice" class="success" role="status">{{ t(notice) }}</p>
        <p v-if="stale" class="error" role="alert">{{ t("Catatan sudah berubah atau dihapus. Tutup detail lalu buka kembali dari daftar terbaru.") }}</p>
        <p v-if="deleteError" class="error" role="alert">{{ t(deleteError) }}</p>
        <div v-if="confirmDelete" class="delete-confirmation" role="group" :aria-label="t('Konfirmasi hapus catatan')"><h3>{{ t("Hapus catatan ini?") }}</h3><p>{{ detail.description || categoryLabel(categoryFor(detail)) }} &middot; {{ formatRupiah(detail.amount) }} &middot; {{ historyDateLabel(detail.date) }}.</p><p>{{ t("Saldo dompet dan anggaran akan dihitung ulang. Catatan dan struknya akan dihapus.") }}</p><div class="detail-actions"><button class="secondary" :disabled="busy" @click="confirmDelete = false; deleteError = ''">{{ t("Batal hapus") }}</button><button class="danger-button" :disabled="busy || stale || !ready" @click="deleteNote">{{ busy ? t('Menghapus...') : t('Ya, Hapus Catatan') }}</button></div></div>
        <div v-else class="detail-actions"><button class="primary" :disabled="stale || !ready" @click="emit('edit', detail)">{{ t("Ubah Catatan") }}</button><button class="secondary danger-text" :disabled="stale || !ready" @click="confirmDelete = true; deleteError = ''; notice = ''">{{ t("Hapus Catatan") }}</button></div>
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
.history-toolbar { display: grid; grid-template-columns: minmax(10rem, 1fr) minmax(12rem, 2fr); gap: 1rem; align-items: end; }
.field { display: grid; gap: .5rem; min-width: 0; }
.field label { color: var(--muted); font-size: .75rem; font-weight: 700; }
input, select { width: 100%; min-width: 0; min-height: 2.8rem; padding: .65rem .8rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--surface); color: var(--ink); font-size: .8rem; }
.history-filters { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1rem; }
.date-range { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; margin-top: 1rem; }
.primary, .secondary, .danger-button { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; padding: .65rem 1rem; border-radius: .65rem; font-size: .8rem; font-weight: 800; }
.primary { color: white; background: #006a61; border: 1px solid #006a61; }
.secondary { color: var(--ink); background: var(--surface); border: 1px solid var(--line); }
.filter-toggle { display: none; }
.filter-dot { width: .4rem; height: .4rem; background: var(--teal); border-radius: 50%; }
.active-filters { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin: 1rem 0; }
.filter-chip { display: inline-flex; align-items: center; gap: .6rem; max-width: 100%; padding: .4rem .65rem; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink); font-size: .72rem; overflow-wrap: anywhere; }
.filter-chip span { font-size: 1rem; }
.text-button { border: 0; padding: .5rem; color: var(--teal); background: transparent; font-size: .75rem; font-weight: 800; }
.history-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1.5rem; }
.list-heading { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin: 1.8rem 0 1rem; }
.list-heading h3 { margin: 0; font-size: 1rem; }
.reload-history { gap: .35rem; padding: .55rem .8rem; font-size: .78rem; font-weight: 700; }
.reload-history .material-symbols-outlined { font-size: 1.1rem; }
.history-summary article { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; align-content: start; column-gap: .45rem; padding: 1.3rem; border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); min-width: 0; }
.history-summary article:first-child { background: color-mix(in srgb, var(--teal) 7%, var(--surface)); }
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
.history-viewport { max-height: min(65vh, 42rem); overflow-y: auto; overflow-anchor: none; border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); }
.history-viewport--paged { height: min(65vh, 42rem); }
.history-viewport:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.history-list { padding: 0; margin: 0; list-style: none; }
.history-day { box-sizing: border-box; display: flex; align-items: center; padding-inline: .9rem; font-size: .76rem; color: var(--muted); background: var(--canvas); }
.history-row { box-sizing: border-box; display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto auto; align-items: center; gap: .65rem; width: 100%; padding: .65rem .9rem; color: var(--ink); background: transparent; border: 0; border-bottom: 1px solid var(--line); text-align: left; }
.history-row:hover { background: color-mix(in srgb, var(--teal) 5%, var(--surface)); }
.history-row:focus-visible { outline-offset: -3px; }
.transaction-icon { display: grid; place-items: center; width: 2.6rem; height: 2.6rem; background: color-mix(in srgb, var(--teal) 10%, var(--surface)); color: var(--teal); border-radius: .75rem; font-size: 1.2rem; }
.transaction-copy { min-width: 0; }
.transaction-copy > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.transaction-copy > strong { font-size: .84rem; }
.transaction-copy > span { margin-top: .25rem; color: var(--muted); font-size: .71rem; }
.transaction-values { min-width: 0; display: grid; justify-items: end; text-align: right; overflow-wrap: anywhere; }
.transaction-amount { font-size: .9rem; font-weight: 800; }
.transaction-balance { margin-top: .18rem; color: var(--muted); font-size: .71rem; }
.receipt-label, .row-arrow { color: var(--muted); font-size: 1.1rem; }
.row-arrow { grid-column: 5; }
.history-empty { padding: 3rem 1rem; margin-top: 1rem; background: var(--surface); border: 1px dashed var(--line); border-radius: 1rem; text-align: center; }
.history-empty > span { font-size: 2.8rem; color: var(--teal); }
.history-empty h3 { margin: 1rem 0 .65rem; font-size: 1.1rem; }
.history-empty p { color: var(--muted); font-size: .82rem; line-height: 1.6; margin-bottom: 1rem; }
.history-detail { margin: auto; padding: 1.5rem; border: 1px solid var(--line); border-radius: 1.1rem; color: var(--ink); background: var(--surface); box-shadow: 0 1.5rem 5rem rgb(0 0 0 / 20%); }
.history-detail::backdrop { background: rgb(12 24 22 / 55%); backdrop-filter: blur(4px); }
.detail-header { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
.detail-header h2 { font-size: 1.15rem; }
.icon-button { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border: 0; background: transparent; color: var(--muted); border-radius: 50%; }
.detail-kind { margin-top: 1rem; color: var(--muted); font-size: .8rem; }
.detail-amount { margin: .6rem 0 1.3rem; font-size: 2rem; font-weight: 800; letter-spacing: -.04em; overflow-wrap: anywhere; }
dl { margin: 0; }
dl > div { display: grid; grid-template-columns: 7rem minmax(0, 1fr); gap: 1rem; padding: .8rem 0; border-top: 1px solid var(--line); font-size: .82rem; }
dt { color: var(--muted); }
dd { margin: 0; text-align: right; font-weight: 600; overflow-wrap: anywhere; }
.receipt-button { display: grid; width: 100%; margin-top: 1rem; padding: .5rem; border: 1px solid var(--line); border-radius: .75rem; background: var(--canvas); color: var(--teal); }
.receipt-button img { max-width: 100%; max-height: 9rem; margin: auto; object-fit: contain; border-radius: .4rem; }
.receipt-button > span { display: flex; align-items: center; justify-content: center; gap: .3rem; padding: .5rem; font-size: .8rem; font-weight: 800; }
.detail-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .6rem; margin-top: 1.5rem; }
.danger-button { color: white; background: #ba1a1a; border: 1px solid #ba1a1a; }
.delete-confirmation { margin-top: 1.3rem; padding: 1rem; border: 1px solid var(--line); border-radius: .8rem; background: var(--canvas); }
.delete-confirmation h3 { font-size: .9rem; }
.delete-confirmation p { margin-top: .6rem; color: var(--muted); font-size: .78rem; line-height: 1.6; overflow-wrap: anywhere; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
html.theme-dark :is(input, select) { color-scheme: dark; }
html.theme-dark :is(.income, .transaction-icon, .text-button, .success, .receipt-button), html.theme-dark .history-heading .eyebrow { color: var(--teal); }
@media (max-width: 640px) {
  .history-heading { align-items: flex-start; flex-direction: column; }
  .history-eyebrow-row { gap: .35rem; }
  .history-heading .eyebrow { font-size: .58rem; letter-spacing: 0; }
  .history-toolbar { grid-template-columns: minmax(0, 1fr) auto; gap: .75rem; }
  .period-field { grid-column: 1 / -1; }
  .filter-toggle { display: inline-flex; }
  .history-filters { display: none; grid-template-columns: 1fr; padding: 1rem; background: var(--surface); border: 1px solid var(--line); border-radius: .8rem; }
  .history-filters.filters-open { display: grid; }
  .history-summary { grid-template-columns: 1fr 1fr; gap: .65rem; }
  .history-summary article { padding: 1rem; }
  .history-summary article:first-child { grid-column: 1 / -1; }
  .history-summary strong { font-size: 1.25rem; }
  .history-row { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto auto; gap: .2rem .55rem; }
  .transaction-icon { grid-row: 1 / 3; }
  .transaction-values { grid-column: 2; grid-row: 2; justify-items: start; text-align: left; }
  .receipt-label { grid-column: 3; grid-row: 1; }
  .row-arrow { grid-column: 3; grid-row: 2; }
  .history-detail { --modal-gutter: 0px; margin: auto 0 0; border-radius: 1.2rem 1.2rem 0 0; padding-bottom: max(1.5rem, env(safe-area-inset-bottom)); }
}
</style>

