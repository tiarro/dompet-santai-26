<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import CategoryCreator from './CategoryCreator.vue'
import FormModalHeader from './FormModalHeader.vue'
import type { CategoryCatalog, SaveCategory } from '~/utils/categories'
import { budgetAccountError, summarizeBudgets, budgetStatusLabels, validBudgetMonth, type MonthlyBudget, type BudgetMode } from '~/utils/budgets'
import { noteAccounts, maxNoteAmount, type MoneyNote } from '~/utils/notes'
import { formatRupiah } from '~/utils/currency'
import { reportRupiahValidity } from '~/utils/rupiahInput'
import ReceiptViewer from './ReceiptViewer.vue'
import BudgetMonthInput from './BudgetMonthInput.vue'
import NumberedPagination from './NumberedPagination.vue'
const { t, locale, categoryLabel } = useAppLanguage()


const props = defineProps<{
  accounts: Array<{ id: string; label: string; balance: number }>
  catalog: CategoryCatalog
  saveCategory: SaveCategory
  categoriesReady: boolean
  budgets: MonthlyBudget[]
  notes: MoneyNote[]
  today: string
  ready: boolean
  error: string
  save: (draft: MonthlyBudget, mode: BudgetMode) => void | Promise<void>
}>()
const emit = defineEmits<{ expense: [category: string, month: string] }>()
const month = ref(props.today.slice(0, 7))
const summary = computed(() => summarizeBudgets(props.budgets, props.notes, month.value, props.today, props.catalog))
const pageSize = 9
const selected = ref('')
const detail = computed(() => summary.value.allocated.find(item => item.id === selected.value))

function paginate<T>(items: () => T[], resetKey: () => string) {
  const page = ref(1)
  const pageCount = computed(() => Math.max(1, Math.ceil(items().length / pageSize)))
  const currentPage = computed(() => Math.min(page.value, pageCount.value))
  const visibleItems = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return items().slice(start, start + pageSize)
  })
  watch(resetKey, () => { page.value = 1 })
  watch(pageCount, count => { page.value = Math.min(page.value, count) })
  return { page, pageCount, currentPage, visibleItems }
}

const { page: categoryPage, pageCount: categoryPageCount, currentPage: currentCategoryPage, visibleItems: visibleCategories } =
  paginate(() => summary.value.allocated, () => month.value)
const { page: expensePage, pageCount: expensePageCount, currentPage: currentExpensePage, visibleItems: visibleExpenses } =
  paginate(() => detail.value?.transactions ?? [], () => month.value + ':' + selected.value)
const route = useRoute()
const router = useRouter()
onMounted(() => watch([() => route.query.category, () => props.ready], async () => {
  const id = route.query.category
  if (typeof id !== 'string' || !props.ready) return
  month.value = props.today.slice(0, 7)
  if (summary.value.allocated.some(item => item.id === id)) selected.value = id
  const query = { ...route.query }; delete query.category
  await router.replace({ query })
  await nextTick()
  document.getElementById('notification-budget-detail')?.focus()
}, { immediate: true, flush: 'post' }))
const receiptViewer = ref<InstanceType<typeof ReceiptViewer> | null>(null)
const monthLabel = computed(() => validBudgetMonth(month.value)
  ? new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(new Date(month.value + '-01T12:00:00'))
  : 'Pilih periode')
const expenseDateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }))
const editor = ref<InstanceType<typeof BaseModal> | null>(null)
const firstInput = ref<HTMLSelectElement | null>(null)
const mode = ref<BudgetMode>('create')
const draftCategory = ref('')
const categoryCreator = ref<InstanceType<typeof CategoryCreator> | null>(null)
const categoryDraftDirty = ref(false)
const categoryCreating = ref(false)
const draftMonth = ref('')
const draftLimit = ref('')
const draftAccount = ref('')
const limitAmount = computed(() => /^\d+$/.test(draftLimit.value) ? Number(draftLimit.value) : NaN)
const accountError = computed(() => props.ready ? budgetAccountError(
  { limit: limitAmount.value, defaultAccount: draftAccount.value },
  Object.fromEntries(props.accounts.map(account => [account.id, account.balance])),
) : '')
const saving = ref(false)
const formError = ref('')
const confirmDiscard = ref(false)
const continueButton = ref<HTMLButtonElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const notice = ref('')
let initialDraft = ''
let previousOverflow = ''
const snapshot = () => JSON.stringify([draftCategory.value, draftMonth.value, draftLimit.value, draftAccount.value])
const duplicate = computed(() => mode.value === 'create' && props.budgets.some(item => item.category === draftCategory.value && item.month === draftMonth.value))
function openEditor(category = '', budget?: MonthlyBudget) {
  categoryCreator.value?.reset()
  mode.value = budget ? 'update' : 'create'
  draftCategory.value = budget?.category ?? category
  draftMonth.value = budget?.month ?? month.value
  draftLimit.value = budget ? String(budget.limit) : ''
  draftAccount.value = budget?.defaultAccount ?? ''
  formError.value = ''
  confirmDiscard.value = false
  initialDraft = snapshot()
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  editor.value?.showModal()
  nextTick(() => {
    editor.value?.querySelector('.form-editor__fields')?.scrollTo(0, 0)
    if (budget) editor.value?.querySelector<HTMLInputElement>('#budget-limit')?.focus()
    else firstInput.value?.focus()
  })
}
function closeEditor() {
  if (!editor.value?.open) return
  categoryCreator.value?.reset()
  editor.value.close()
  document.body.style.overflow = previousOverflow
}
function requestClose() {
  if (saving.value) return
  if (snapshot() === initialDraft && !categoryDraftDirty.value) {
    closeEditor()
    return
  }
  confirmDiscard.value = true
  nextTick(() => continueButton.value?.focus())
}
function resumeEditing() {
  confirmDiscard.value = false
  nextTick(() => cancelButton.value?.focus())
}
async function submit(event: Event) {
  const form = event.currentTarget as HTMLFormElement
  if (saving.value || confirmDiscard.value || !props.ready || categoryCreating.value || accountError.value) return
  formError.value = ''
  const limit = limitAmount.value
  if (!props.catalog.expense.some(item => item.id === draftCategory.value)) {
    formError.value = 'Pilih kategori anggaran.'; return
  }
  if (!validBudgetMonth(draftMonth.value)) { formError.value = 'Pilih periode yang valid.'; return }
  if (!Number.isSafeInteger(limit) || limit <= 0 || limit > maxNoteAmount) {
    formError.value = 'Isi batas Rp1 sampai Rp999.999.999.999, tanpa desimal.'; return
  }
  if (!reportRupiahValidity(form)) return
  saving.value = true
  try {
    await props.save({ month: draftMonth.value, category: draftCategory.value, limit,
      ...(draftAccount.value ? { defaultAccount: draftAccount.value } : {}),
    }, mode.value)
    month.value = draftMonth.value
    notice.value = mode.value === 'create' ? 'Anggaran berhasil dibuat.' : 'Anggaran berhasil diubah.'
    closeEditor()
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'Anggaran belum tersimpan. Coba lagi.'
  } finally { saving.value = false }
}
watch(month, () => { selected.value = ''; notice.value = ''; receiptViewer.value?.close() })
onBeforeUnmount(closeEditor)
</script>

<template>
  <section class="budget-overview">
    <header class="page-heading">
      <div class="page-heading__eyebrow-row"><p class="eyebrow">{{ t("Rencana kecil, langkah lebih tenang") }}</p><div class="page-heading__date"><slot name="date" /></div></div>
      <div class="page-heading__main"><div><h2>{{ t("Anggaran") }}</h2><p>{{ t("Atur batas pengeluaran bulanan sesuai kebutuhanmu.") }}</p></div><button class="primary" :disabled="!ready" @click="openEditor()"><span class="material-symbols-outlined" aria-hidden="true">add</span>{{ t("Buat Anggaran") }}</button></div>
    </header>
    <aside class="budget-warning" role="note" :aria-label="t('Peringatan anggaran')">
      <span class="material-symbols-outlined" aria-hidden="true">warning</span>
      <div><strong>{{ t("Perhatian") }}</strong><p>{{ t("Anggaran membantu memantau pengeluaran dan tidak mengurangi saldo dompet. Batas yang terlewati akan diberi peringatan.") }}</p></div>
    </aside>
    <div v-if="!detail" class="period-row">
      <label for="budget-period">{{ t("Periode") }} <BudgetMonthInput id="budget-period" v-model="month" /></label>
    </div>
    <p v-if="error" class="error" role="alert">{{ t(error) }}</p>
    <p v-else-if="!ready" role="status">{{ t("Memuat anggaran dan catatan...") }}</p>
    <template v-else>
      <p v-if="notice" class="success" role="status">{{ t(notice) }}</p>
      <template v-if="detail">
        <button class="text-button back" @click="selected = ''"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>{{ t("Semua anggaran") }}</button>
        <section id="notification-budget-detail" class="detail-card" tabindex="-1">
          <div class="section-title">
            <div class="category-title">
              <span class="category-icon material-symbols-outlined" aria-hidden="true">{{ detail.icon }}</span>
              <h3>{{ categoryLabel(detail) }}</h3>
            </div>
            <span class="status" :class="detail.status!">{{ t(budgetStatusLabels[detail.status!]) }}</span>
          </div>
          <div class="metrics detail-metrics">
            <div><span>{{ t("Batas anggaran") }}</span><strong>{{ formatRupiah(detail.limit) }}</strong></div>
            <div><span>{{ t("Terpakai") }}</span><strong>{{ formatRupiah(detail.spent) }}</strong></div>
            <div :class="{ error: detail.remaining < 0 }"><span>{{ detail.remaining < 0 ? t('Melebihi batas') : t('Sisa anggaran') }}</span><strong>{{ formatRupiah(Math.abs(detail.remaining)) }}</strong></div>
          </div>
          <div class="track" :class="detail.status!" aria-hidden="true"><span :style="{ width: detail.progress + '%' }" /></div>
          <p v-if="detail.budget?.defaultAccount" class="wallet-preference"><span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>{{ t("Biasanya bayar dari") }} {{ t(noteAccounts.find(account => account.id === detail?.budget?.defaultAccount)?.label) }}{{ t(". Bisa diganti saat mencatat.") }}</p>
          <div class="detail-actions"><button class="primary" :disabled="month > today.slice(0, 7)" @click="emit('expense', detail.id, month)">{{ t("Catat Pengeluaran") }}</button><button class="secondary" @click="openEditor(detail.id, detail.budget)">{{ t("Ubah Anggaran") }}</button></div>
          <p v-if="month > today.slice(0, 7)" class="muted">{{ t("Pengeluaran dapat dicatat saat periode ini dimulai.") }}</p>
        </section>
        <section class="history-transactions history-transactions--static transactions" aria-labelledby="budget-expense-title">
          <header class="list-heading">
            <h3 id="budget-expense-title" class="budget-expense-title">
              <span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>
              {{ t('Pengeluaran {category} untuk {period}', { category: categoryLabel(detail), period: monthLabel }) }}
            </h3>
          </header>
          <ul v-if="detail.transactions.length" class="history-list" :aria-label="t('Daftar pengeluaran')">
            <li v-for="(note, index) in visibleExpenses" :key="note.id">
              <h4 v-if="note.date !== visibleExpenses[index - 1]?.date" class="history-day">
                <span class="material-symbols-outlined" aria-hidden="true">calendar_today</span>
                {{ expenseDateFormat.format(new Date(note.date + 'T12:00:00')) }}
              </h4>
              <div class="history-row">
                <span class="transaction-icon material-symbols-outlined" aria-hidden="true">{{ detail.icon }}</span>
                <div class="transaction-copy">
                  <strong>{{ note.description || categoryLabel(detail) }}</strong>
                  <span>{{ t(noteAccounts.find(account => account.id === note.account)?.label) }}</span>
                  <button v-if="note.receipt" type="button" class="text-button expense-receipt" @click="receiptViewer?.open(note.receipt)">
                    <span class="material-symbols-outlined" aria-hidden="true">attach_file</span>
                    {{ t("Lihat struk") }}
                  </button>
                </div>
                <div class="transaction-values"><strong class="transaction-amount">{{ formatRupiah(note.amount) }}</strong></div>
              </div>
            </li>
          </ul>
          <div v-else class="history-empty">
            <span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>
            <p>{{ t("Belum ada pengeluaran untuk kategori ini pada periode tersebut.") }}</p>
          </div>
          <NumberedPagination
            v-if="detail.transactions.length"
            class="history-pagination"
            show-numbers-on-mobile
            :page="currentExpensePage"
            :page-count="expensePageCount"
            :page-size="pageSize"
            :total="detail.transactions.length"
            item-label=""
            navigation-label="Halaman pengeluaran"
            @change="expensePage = $event"
          />
        </section>
      </template>
      <template v-else>
        <div class="metrics summary-metrics" :aria-label="t('Ringkasan anggaran')">
          <div>
            <div class="budget-metric-heading">
              <i class="budget-metric-icon material-symbols-outlined" aria-hidden="true">account_balance_wallet</i>
              <span>{{ t("Total anggaran") }}</span>
            </div>
            <strong>{{ formatRupiah(summary.limit) }}</strong>
            <small>{{ summary.allocated.length }} {{ t("kategori diatur") }}</small>
          </div>
          <div>
            <div class="budget-metric-heading">
              <i class="budget-metric-icon material-symbols-outlined" aria-hidden="true">payments</i>
              <span>{{ t("Terpakai") }}</span>
            </div>
            <strong>{{ formatRupiah(summary.spent) }}</strong>
            <small>{{ t("Pada kategori yang dianggarkan") }}</small>
          </div>
          <div :class="{ error: summary.remaining < 0 }">
            <div class="budget-metric-heading">
              <i class="budget-metric-icon material-symbols-outlined" aria-hidden="true">{{ summary.remaining < 0 ? 'warning' : 'savings' }}</i>
              <span>{{ summary.remaining < 0 ? t('Melebihi total anggaran') : t('Sisa anggaran') }}</span>
            </div>
            <strong>{{ formatRupiah(Math.abs(summary.remaining)) }}</strong>
            <small>{{ monthLabel }}</small>
          </div>
        </div>
        <div class="section-title"><h3>{{ t("Anggaran per kategori") }}</h3><span class="muted">{{ monthLabel }}</span></div>
        <div v-if="summary.allocated.length" class="category-cards">
          <button v-for="item in visibleCategories" :key="item.id" class="category-card" :aria-label="t('Lihat anggaran ') + item.label" @click="selected = item.id">
            <div class="section-title"><span class="category-icon material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span><span class="status" :class="item.status!">{{ t(budgetStatusLabels[item.status!]) }}</span></div>
            <h4>{{ categoryLabel(item) }}</h4><p class="budget-spent"><strong>{{ formatRupiah(item.spent) }}</strong><span> {{ t("dari") }} {{ formatRupiah(item.limit) }}</span></p>
            <p v-if="item.budget?.defaultAccount" class="wallet-preference">{{ t("Biasanya:") }} {{ t(noteAccounts.find(account => account.id === item.budget?.defaultAccount)?.label) }}</p>
            <div class="track" :class="item.status!" aria-hidden="true"><span :style="{ width: item.progress + '%' }" /></div>
            <div class="card-footer"><span :class="{ error: item.remaining < 0 }">{{ item.remaining < 0 ? t('Lebih ') : t('Sisa ') }}{{ formatRupiah(Math.abs(item.remaining)) }}</span><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></div>
          </button>
        </div>
        <div v-else class="empty-state"><span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span><h3>{{ t("Mulai atur anggaranmu") }}</h3><p>{{ t("Belum ada anggaran untuk") }} {{ monthLabel }}.<br>{{ t("Mulai dari satu kategori yang paling sering kamu gunakan.") }}</p><button class="primary" @click="openEditor()">{{ t("Atur anggaran pertama") }}</button></div>
        <NumberedPagination
          v-if="summary.allocated.length"
          show-numbers-on-mobile
          :page="currentCategoryPage"
          :page-count="categoryPageCount"
          :page-size="pageSize"
          :total="summary.allocated.length"
          :item-label="t('kategori')"
          navigation-label="Halaman anggaran per kategori"
          @change="categoryPage = $event"
        />
        <section v-if="summary.unbudgeted.length" class="history-transactions history-transactions--static unbudgeted" aria-labelledby="budget-unallocated-title">
          <header class="list-heading">
            <h3 id="budget-unallocated-title">
              <span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>
              {{ t("Pengeluaran tanpa anggaran") }}
            </h3>
            <strong class="transaction-amount unbudgeted-total">{{ formatRupiah(summary.unbudgetedSpent) }}</strong>
          </header>
          <p class="muted unbudgeted-description">{{ t("Pengeluaran ini belum masuk ringkasan anggaran di atas.") }}</p>
          <ul class="history-list">
            <li v-for="item in summary.unbudgeted" :key="item.id" class="history-row unbudgeted-row">
              <span class="transaction-icon material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span>
              <div class="transaction-copy"><strong>{{ categoryLabel(item) }}</strong></div>
              <div class="transaction-values"><strong class="transaction-amount">{{ formatRupiah(item.spent) }}</strong></div>
              <button class="secondary unbudgeted-action" type="button" @click="openEditor(item.id)">
                {{ t("Atur Anggaran") }}<span class="sr-only"> {{ categoryLabel(item) }}</span>
              </button>
            </li>
          </ul>
        </section>
      </template>
    </template>
    <BaseModal ref="editor" class="form-editor" aria-labelledby="budget-editor-title" aria-describedby="budget-editor-description">
      <FormModalHeader
        id-prefix="budget-editor"
        :title="mode === 'create' ? t('Buat Anggaran') : t('Ubah Anggaran')"
        :description="t('Tentukan batas yang nyaman untuk satu kategori.')"
        icon="account_balance_wallet"
        :close-label="t('Tutup form anggaran')"
        :busy="saving"
        @close="requestClose"
      />
      <form class="form-editor__form" :aria-busy="saving" novalidate @submit.prevent="submit">
        <div class="form-editor__fields">
          <fieldset class="form-editor__fieldset" :disabled="saving">
            <div class="form-editor__field">
              <div class="form-editor__field-label">
                <span class="material-symbols-outlined" aria-hidden="true">category</span>
                <label for="budget-category">{{ t('Kategori') }}</label>
              </div>
              <span class="form-editor__select">
                <select id="budget-category" ref="firstInput" v-model="draftCategory" :disabled="mode === 'update'" required>
                  <option value="" disabled>{{ t('Pilih kategori') }}</option>
                  <option v-for="item in catalog.expense.filter(item => !item.archived || item.id === draftCategory)" :key="item.id" :value="item.id">{{ categoryLabel(item) }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
              <CategoryCreator v-if="mode === 'create'" ref="categoryCreator" class="budget-category-creator" type="expense" :save="saveCategory" :ready="categoriesReady" @created="draftCategory = $event.id" @dirty="categoryDraftDirty = $event" @editing="categoryCreating = $event" />
            </div>
            <div class="form-editor__field">
              <div class="form-editor__field-label">
                <span class="material-symbols-outlined" aria-hidden="true">event</span>
                <label for="budget-month">{{ t('Bulan anggaran') }}</label>
              </div>
              <BudgetMonthInput id="budget-month" v-model="draftMonth" class="budget-editor-month" :disabled="mode === 'update'" required />
            </div>
            <div class="form-editor__field form-editor__amount-panel">
              <div class="form-editor__field-label">
                <span class="material-symbols-outlined" aria-hidden="true">payments</span>
                <label for="budget-limit">{{ t('Batas anggaran (Rp)') }}</label>
              </div>
              <RupiahInput id="budget-limit" v-model="draftLimit" class="form-editor__amount-input" :aria-label="t('Batas anggaran (Rp)')" :min-amount="1" :placeholder="t('Contoh: 500000')" required />
            </div>
            <div class="form-editor__field">
              <div class="form-editor__field-label">
                <span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
                <label for="budget-default-account">{{ t('Biasanya bayar dari (opsional)') }}</label>
              </div>
              <span class="form-editor__select">
                <select id="budget-default-account" v-model="draftAccount" :aria-invalid="!!accountError" :aria-describedby="accountError ? 'budget-default-account-help budget-account-error' : 'budget-default-account-help'">
                  <option value="">{{ t('Tanpa pilihan default') }}</option>
                  <option v-if="draftAccount && !accounts.some(account => account.id === draftAccount)" :value="draftAccount" disabled>{{ t(noteAccounts.find(account => account.id === draftAccount)?.label) }} {{ t('(tidak tersedia)') }}</option>
                  <option v-for="account in accounts" :key="account.id" :value="account.id">{{ t(account.label) }} &middot; {{ formatRupiah(account.balance) }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
              <p id="budget-default-account-help" class="muted">{{ t('Dompet otomatis terpilih saat mencatat pengeluaran kategori ini. Kamu tetap bisa menggantinya. Mengatur pilihan ini tidak mengurangi saldo.') }}</p>
              <p v-if="accountError" id="budget-account-error" class="form-editor__error" role="alert">{{ t(accountError) }}</p>
            </div>
          </fieldset>
        </div>
        <footer class="form-editor__footer">
          <template v-if="confirmDiscard">
            <p class="form-editor__error" role="alert">{{ t('Isian belum disimpan. Tutup dan buang isian?') }}</p>
            <div class="form-editor__footer-actions">
              <button ref="continueButton" type="button" class="secondary" @click="resumeEditing">{{ t('Lanjut mengisi') }}</button>
              <button type="button" class="secondary budget-discard" @click="closeEditor">{{ t('Buang isian') }}</button>
            </div>
          </template>
          <template v-else>
            <p v-if="duplicate" class="form-editor__error" role="alert">{{ t('Kategori ini sudah memiliki anggaran pada periode tersebut. Gunakan Ubah Anggaran.') }}</p>
            <p v-if="formError" class="form-editor__error" role="alert">{{ t(formError) }}</p>
            <div class="form-editor__footer-actions">
              <button ref="cancelButton" type="button" class="secondary" :disabled="saving" @click="requestClose">{{ t('Batal') }}</button>
              <button class="primary" type="submit" :disabled="saving || !ready || duplicate || categoryCreating || !!accountError" :aria-describedby="accountError ? 'budget-account-error' : undefined">
                <span class="material-symbols-outlined" aria-hidden="true">check</span>{{ t('Simpan Anggaran') }}
              </button>
            </div>
          </template>
        </footer>
      </form>
    </BaseModal>
    <ReceiptViewer ref="receiptViewer" />
  </section>
</template>

<style scoped>
.wallet-preference { display: flex; align-items: center; gap: .4rem; margin-top: .75rem; color: var(--muted); font-size: .73rem; line-height: 1.6; }
.wallet-preference .material-symbols-outlined { font-size: 1.1rem; flex: none; }
.budget-overview { color: var(--ink); }
h2, h3, h4, p { margin: 0; }
button, input, select { font: inherit; }
button { cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.budget-warning { display: flex; align-items: flex-start; gap: .75rem; padding: .9375rem .875rem; margin-bottom: var(--space-section, 1.5rem); border: 1px solid color-mix(in srgb, var(--warning) 55%, var(--line)); border-left: 4px solid var(--warning); border-radius: .75rem; background: color-mix(in srgb, var(--warning) 12%, var(--surface)); color: var(--ink); font-size: .85rem; line-height: 1.6; }
.budget-warning > .material-symbols-outlined { flex: none; color: var(--warning); font-size: 1.4rem; }
.budget-warning strong { display: block; font-weight: 800; }
.budget-warning p { margin: .25rem 0 0; }
.page-heading { display: block; margin-bottom: 1.8rem; }
.page-heading__eyebrow-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.page-heading__eyebrow-row .eyebrow { white-space: nowrap; }
.page-heading__date { flex: 0 0 auto; }
.page-heading__main { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; }
.page-heading__main > div { min-width: 0; }
.page-heading__main > .primary { flex: none; }
.page-heading h2 { margin: .35rem 0 .65rem; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.04em; }
.page-heading p { color: var(--muted); font-size: .88rem; line-height: 1.6; }
.page-heading .eyebrow { color: var(--teal); font-size: .7rem; font-weight: 800; letter-spacing: .04em; }
.primary, .secondary, .text-button { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; padding: .7rem 1rem; border-radius: .7rem; font-size: .8rem; font-weight: 800; text-decoration: none; }
.primary { background: var(--teal); color: #fff; border: 1px solid var(--teal); }
.secondary { color: var(--ink); background: var(--surface); border: 1px solid var(--line); }
.text-button { padding: .4rem 0; border: 0; color: var(--teal); background: transparent; }
.period-row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
.period-row label { display: flex; align-items: center; gap: .8rem; color: var(--muted); font-size: .8rem; }
input, select { width: 100%; box-sizing: border-box; min-height: 2.8rem; padding: .65rem .8rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--surface); color: var(--ink); }
.period-row input { width: auto; max-width: 14rem; }
.metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.metrics > div { min-width: 0; }
.summary-metrics { margin-bottom: 2rem; }
.summary-metrics > div { padding: 1.3rem; background-color: var(--surface); border: 1px solid var(--line); border-radius: 1rem; }
.metrics span, .metrics small { display: block; color: var(--muted); font-size: .75rem; line-height: 1.5; }
.budget-metric-heading { display: flex; align-items: center; gap: .45rem; }
.budget-metric-heading > span { min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
.budget-metric-icon { display: grid; flex: 0 0 2rem; place-items: center; height: 2rem; border-radius: .6rem; color: var(--teal); background: color-mix(in srgb, currentColor 12%, var(--surface)); font-size: 1.1rem; }
.error .budget-metric-icon { color: var(--danger); }
.metrics strong { display: block; margin: .7rem 0 .35rem; font-size: clamp(1.1rem, 2vw, 1.7rem); letter-spacing: -.04em; overflow-wrap: anywhere; }
.metrics small { font-size: .68rem; }
.section-title { display: flex; align-items: center; justify-content: space-between; gap: .8rem; }
.section-title h3 { font-size: 1rem; }
.section-title > .muted { font-size: .75rem; }
.category-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1rem; }
.category-card { min-width: 0; text-align: left; padding: 1.2rem; color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: 1rem; transition: border-color .15s, transform .15s; }
.category-card:hover { border-color: var(--teal); transform: translateY(-2px); }
.category-icon { display: grid; flex: none; place-items: center; width: 2.8rem; height: 2.8rem; border-radius: .8rem; background: color-mix(in srgb, var(--teal) 10%, var(--surface)); color: var(--teal); }
.status { flex-shrink: 0; padding: .35rem .55rem; border-radius: 999px; font-size: .63rem; font-weight: 800; color: var(--teal); background: color-mix(in srgb, var(--teal) 8%, var(--surface)); }
.status.near-limit { color: var(--warning); background: color-mix(in srgb, var(--warning) 10%, var(--surface)); }
.status.reached, .status.exceeded { color: var(--danger); background: color-mix(in srgb, var(--danger) 9%, var(--surface)); }
.category-card h4 { overflow-wrap: anywhere; margin: 1rem 0 .75rem; font-size: .95rem; }
.budget-spent { display: flex; flex-wrap: wrap; gap: .25rem; align-items: baseline; overflow-wrap: anywhere; }
.budget-spent strong { font-size: 1.1rem; }
.budget-spent span, .card-footer { font-size: .72rem; color: var(--muted); }
.track { height: .45rem; margin: 1rem 0; overflow: hidden; background: var(--line); border-radius: 99px; }
.track span { display: block; height: 100%; border-radius: inherit; background: var(--teal); }
.track.near-limit span { background: var(--warning); }
.track.reached span, .track.exceeded span { background: var(--danger); }
.card-footer { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.card-footer .material-symbols-outlined { font-size: 1.1rem; color: var(--teal); }
.empty-state { margin-top: 1rem; padding: 2.75rem 1rem; text-align: center; border: 1px dashed var(--line); border-radius: 1rem; background: var(--surface); }
.empty-state > .material-symbols-outlined { color: var(--teal); font-size: 2.75rem; margin-bottom: 1rem; }
.empty-state p { margin: .75rem 0 1.25rem; color: var(--muted); font-size: .85rem; line-height: 1.7; }
.transactions { min-height: 25rem; }
.budget-expense-title { overflow-wrap: anywhere; }
.muted { color: var(--muted); font-size: .8rem; line-height: 1.6; }
.unbudgeted > .list-heading { flex-wrap: wrap; }
.unbudgeted-total { margin-inline-start: auto; color: var(--teal-dark); text-align: end; overflow-wrap: anywhere; }
.unbudgeted-description { margin: 0; padding: 0 var(--history-list-gutter) .8rem; }
.unbudgeted .unbudgeted-row { grid-template-columns: auto minmax(0, 1fr) minmax(0, max-content) auto; }
.unbudgeted-row:last-child { border-bottom: 0; }
.unbudgeted-action { position: relative; border-color: color-mix(in srgb, var(--teal) 30%, var(--line)); color: var(--teal-dark); background: var(--teal-soft); }
.unbudgeted-action:hover { border-color: var(--teal); }
.footnote { margin: 1.5rem 0 0; color: var(--muted); font-size: .73rem; line-height: 1.7; }
.error { color: var(--danger); }
.success { margin-bottom: 1rem; color: var(--teal); font-size: .8rem; }
.text-button.back { margin-bottom: .75rem; padding-inline: .75rem; }
.text-button.back > .material-symbols-outlined { font-size: 1rem; }
.detail-card { padding: 1.5rem; border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); }
.category-title h3 { min-width: 0; overflow-wrap: anywhere; }
.category-title { min-width: 0; display: flex; align-items: center; gap: .8rem; }
.detail-metrics { margin-top: 1.5rem; }
.detail-actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1.2rem; }
.detail-card > .muted { margin-top: .75rem; }
.expense-receipt { display: inline-flex; min-height: 2.25rem; font-size: .75rem; }
.expense-receipt .material-symbols-outlined { font-size: 1rem; }
.budget-category-creator { margin-top: 0; }
.budget-editor-month { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 6rem); }
.budget-editor-month :deep(select), .budget-editor-month :deep(input) { box-sizing: border-box; width: 100%; min-width: 0; min-height: 3rem; border-color: var(--field-border, var(--line)); border-radius: .75rem; font-size: .8125rem; }
.form-editor .form-editor__select > select[aria-invalid='true'] { border-color: var(--danger); }
.form-editor__footer .form-editor__error { margin-bottom: .65rem; }
.budget-discard { border-color: color-mix(in srgb, var(--danger) 40%, var(--line)); color: var(--danger); }
.discard { padding: .8rem; background: var(--canvas); border-radius: .6rem; border: 1px solid var(--line); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
html.theme-dark .status.safe, html.theme-dark .success, html.theme-dark .text-button, html.theme-dark .eyebrow, html.theme-dark .category-icon, html.theme-dark .card-footer .material-symbols-outlined { color: var(--teal); }
html.theme-dark input { color-scheme: dark; }
html.theme-dark .primary { border-color: var(--teal); }
@media (max-width: 1200px) { .category-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) {
  .page-heading__eyebrow-row { gap: .35rem; }
  .page-heading__eyebrow-row .eyebrow { font-size: .58rem; letter-spacing: 0; }
  .page-heading__main { align-items: flex-start; flex-direction: column; gap: 1rem; }
  .page-heading__main > .primary { width: 100%; }
  :is(.page-heading__main p, .budget-warning, .period-row label, .empty-state p, .unbudgeted > .muted, .transactions .history-empty p) { font-size: .75rem; }
  :is(.section-title h3, .empty-state h3, .transactions > .list-heading h3, .unbudgeted > .list-heading h3) { font-size: .875rem; }
  :is(.unbudgeted, .transactions) :is(.transaction-copy > strong, .transaction-amount) { font-size: .8125rem; }
  :is(.section-title > .muted, .detail-card .wallet-preference, .transactions .history-day, .transactions .transaction-copy > span, .expense-receipt) { font-size: .6875rem; }
  .period-row { align-items: flex-start; flex-direction: column; gap: .75rem; }
  .metrics { grid-template-columns: 1fr; gap: .7rem; }
  .summary-metrics > div { padding: 1rem; }
  .metrics strong { font-size: 1.25rem; margin-top: .4rem; }
  .category-cards { grid-template-columns: 1fr; }
  .detail-card { padding: 1rem; }
  .detail-metrics { grid-template-columns: 1fr 1fr; }
  .detail-metrics strong { font-size: 1.15rem; }
  .unbudgeted .unbudgeted-row { grid-template-columns: auto minmax(0, 1fr) minmax(0, max-content); }
  .unbudgeted-action { grid-area: 1 / 3 / 3; padding-inline: .65rem; font-size: .75rem; }
}
</style>

