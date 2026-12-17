<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import FormModalHeader from './FormModalHeader.vue'
import DashboardEmptyState from './DashboardEmptyState.vue'
import CardPagination from './CardPagination.vue'
import BillStatusTabs from './BillStatusTabs.vue'
import { billStatus, sortBills, type Bill, type BillDraft } from '~/utils/bills'
import { noteAccounts } from '~/utils/notes'
import { formatRupiah } from '~/utils/currency'
import type { CategoryCatalog } from '~/utils/categories'
const { t, locale, categoryLabel } = useAppLanguage()


const props = defineProps<{ bills: ReturnType<typeof useBills>; today: string; catalog: CategoryCatalog; activeAccounts: string[]; ready: boolean }>()
const { items, owner, loading, busy, error, refresh, save, complete, remove } = props.bills
const tab = ref<'pending' | 'paid'>('pending')
const pending = computed(() => sortBills(items.value.filter(b => b.status === 'pending')))
const paid = computed(() => sortBills(items.value.filter(b => b.status === 'paid')).reverse())
const total = computed(() => pending.value.reduce((sum, bill) => sum + bill.amount, 0))
const dueCounts = computed(() => {
  const counts = { overdue: 0, upcoming: 0 }
  for (const bill of pending.value) {
    const { tone } = billStatus(bill, props.today)
    if (tone === 'late') counts.overdue++
    else if (tone === 'today' || tone === 'soon') counts.upcoming++
  }
  return counts
})
const editor = ref<InstanceType<typeof BaseModal> | null>(null)
const statusTabs = ref<InstanceType<typeof BillStatusTabs> | null>(null)
const actionNotice = ref<HTMLElement | null>(null)
const editing = ref<Bill>()
const deleteCandidate = ref<Bill>()
const notice = ref('')
const paidNotice = ref('')
const formError = ref('')
const actionError = ref<{ id: string; message: string }>()
const discard = ref(false)
const draft = ref<BillDraft>({ name: '', amount: NaN, estimated: false, due_on: props.today, recurrence: 'once', category_code: 'bills', account_code: 'bank' })
let initial = ''
let previousOverflow: string | undefined
let discardTrigger: HTMLElement | null = null
function showDialog(dialog: InstanceType<typeof BaseModal> | null) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  if (previousOverflow === undefined) previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
}
function restoreScroll() {
  if (editor.value?.open || previousOverflow === undefined) return
  document.body.style.overflow = previousOverflow
  previousOverflow = undefined
}
function closeEditor() {
  editor.value?.close()
  restoreScroll()
}
const walletOptions = computed(() => noteAccounts.filter(w => w.id !== 'savings' && (props.activeAccounts.includes(w.id) || w.id === editing.value?.account_code)))
const categoryOptions = computed(() => props.catalog.expense.filter(c => !c.archived || c.id === editing.value?.category_code))
function open(bill?: Bill) {
  editing.value = bill ? { ...bill } : undefined
  draft.value = bill ? { name: bill.name, amount: bill.amount, estimated: bill.estimated, due_on: bill.due_on, recurrence: bill.recurrence, category_code: bill.category_code, account_code: bill.account_code }
    : { name: '', amount: NaN, estimated: false, due_on: props.today, recurrence: 'once', category_code: categoryOptions.value.find(c => c.id === 'bills')?.id ?? categoryOptions.value[0]?.id ?? '', account_code: walletOptions.value[0]?.id ?? '' }
  initial = JSON.stringify(draft.value); formError.value = ''; discard.value = false
  discardTrigger = null
  showDialog(editor.value)
}
function close() {
  if (busy.value) return
  if (JSON.stringify(draft.value) !== initial) {
    discardTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    discard.value = true
    nextTick(() => editor.value?.querySelector<HTMLButtonElement>('.bill-continue')?.focus())
  }
  else editor.value?.close()
}
function continueEditing() {
  discard.value = false
  discardTrigger?.focus()
}
async function submit() {
  formError.value = ''
  try {
    if (!categoryOptions.value.some(c => c.id === draft.value.category_code) || !walletOptions.value.some(w => w.id === draft.value.account_code)) throw new Error('Pilih kategori dan dompet yang tersedia.')
    if (await save(draft.value, editing.value)) { editor.value?.close(); notice.value = 'Pengingat tagihan tersimpan.' }
  } catch (reason) {
    formError.value = (reason as Error).message
    await nextTick()
    editor.value?.querySelector<HTMLElement>('.form-editor__error')?.focus()
  }
}
const billDateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }))
function billDateLabel(date: string) {
  return billDateFormat.value.format(new Date(`${date}T12:00:00`))
}

function requestDelete(bill: Bill, event: MouseEvent) {
  const row = (event.currentTarget as HTMLButtonElement).closest('li')
  deleteCandidate.value = { ...bill }
  actionError.value = undefined
  nextTick(() => row?.querySelector<HTMLButtonElement>('.bill-delete-cancel')?.focus())
}

function cancelDelete(event: MouseEvent) {
  const row = (event.currentTarget as HTMLButtonElement).closest('li')
  deleteCandidate.value = undefined
  actionError.value = undefined
  nextTick(() => row?.querySelector<HTMLButtonElement>('.bill-action--delete')?.focus())
}

async function runBillAction(bill: Bill, action: 'paid' | 'delete') {
  if (busy.value) return
  const actionOwner = owner.value
  actionError.value = undefined
  notice.value = ''
  paidNotice.value = ''
  try {
    const result = action === 'paid' ? await complete(bill) : await remove(bill)
    if (!result || owner.value !== actionOwner) return
    if (result === true) {
      notice.value = 'Pengingat dihapus.'
      deleteCandidate.value = undefined
    } else {
      paidNotice.value = t('{name} ditandai lunas.', { name: bill.name })
    }
    await nextTick()
    if (document.activeElement === document.body) {
      if (action === 'paid') statusTabs.value?.focusTab(tab.value, { preventScroll: true })
      else actionNotice.value?.focus({ preventScroll: true })
    }
  } catch (reason) {
    if (owner.value === actionOwner) actionError.value = { id: bill.id, message: (reason as Error).message }
  }
}
watch(tab, () => { deleteCandidate.value = undefined })
watch(owner, () => {
  closeEditor()
  notice.value = ''
  paidNotice.value = ''
  deleteCandidate.value = undefined
  actionError.value = undefined
  tab.value = 'pending'
})
onBeforeUnmount(closeEditor)
const route = useRoute()
const router = useRouter()
onMounted(() => watch([() => route.query.bill, items, loading, () => props.ready], async () => {
  const id = route.query.bill
  if (typeof id !== 'string' || loading.value || error.value || !props.ready || !editor.value) return
  const bill = items.value.find(item => item.id === id)
  if (bill?.status === 'pending') open(bill)
  else notice.value = 'Pengingat sudah selesai atau tidak tersedia.'
  const query = { ...route.query }; delete query.bill
  await router.replace({ query })
}, { immediate: true, flush: 'post' }))
</script>

<template>
  <section class="widget-card bills-card" aria-labelledby="bills-title">
    <div class="section-heading"><h2 id="bills-title">{{ t("Tagihan Mendatang") }}</h2><button class="add-bill-button primary" type="button" :disabled="!ready || loading || busy || !!error" @click="open()"><span class="material-symbols-outlined" aria-hidden="true">add</span><span>{{ t("Tambah tagihan") }}</span></button></div>
    <p class="explanation">{{ t("Pengingat saja. Menandai lunas tidak mengurangi saldo atau membuat catatan pengeluaran.") }}</p>
    <p v-if="error" role="alert">{{ t(error) }} <button type="button" :disabled="busy || loading" @click="refresh">{{ t("Muat ulang") }}</button></p>
    <p v-else-if="loading && !busy" role="status">{{ t("Memuat tagihan...") }}</p>
    <p v-if="notice" ref="actionNotice" class="bill-notice" role="status" tabindex="-1">{{ t(notice) }}</p>
    <p class="bill-paid-status" role="status">{{ paidNotice }}</p>
    <div v-show="(!loading || busy) && !error" class="bill-content">
      <div v-if="dueCounts.overdue || dueCounts.upcoming" class="bill-reminders" role="status">
        <p v-if="dueCounts.overdue" class="bill-reminder bill-reminder--overdue">
          <span class="material-symbols-outlined" aria-hidden="true">warning</span>
          {{ t(dueCounts.overdue === 1 ? '1 tagihan sudah lewat jatuh tempo.' : '{count} tagihan sudah lewat jatuh tempo.', { count: dueCounts.overdue }) }}
        </p>
        <p v-if="dueCounts.upcoming" class="bill-reminder bill-reminder--upcoming">
          <span class="material-symbols-outlined" aria-hidden="true">schedule</span>
          {{ t(dueCounts.upcoming === 1 ? '1 tagihan jatuh tempo hari ini hingga 3 hari ke depan.' : '{count} tagihan jatuh tempo hari ini hingga 3 hari ke depan.', { count: dueCounts.upcoming }) }}
        </p>
      </div>
      <p class="bill-total">{{ t("Total belum lunas:") }} <strong>{{ formatRupiah(total) }}</strong><small v-if="pending.some(b => b.estimated)">{{ t("Termasuk nominal perkiraan.") }}</small></p>
      <BillStatusTabs ref="statusTabs" v-model="tab" />
      <div class="bill-panels">
        <div
          v-for="(statusBills, status) in { pending, paid }"
          :id="`bill-${status}-panel`"
          :key="status"
          class="bill-list-panel"
          role="tabpanel"
          :aria-labelledby="`bill-${status}-tab`"
          :inert="status !== tab || undefined"
          tabindex="0"
        >
          <CardPagination numbered :items="statusBills" :page-size="2" :label="t('Tagihan Mendatang')" :reset-key="owner" v-slot="{ items: bills }">
            <ul v-if="bills.length" class="reminder-list">
              <li v-for="bill in bills" :key="bill.id" class="reminder-item">
                <div class="bill-title"><strong>{{ bill.name }}</strong><span class="bill-status" :class="billStatus(bill, today).tone">{{ t(billStatus(bill, today, locale).label) }}</span></div>
                <p>{{ formatRupiah(bill.amount) }}{{ bill.estimated ? t(' (perkiraan)') : '' }}</p>
                <p class="bill-meta">{{ billDateLabel(bill.due_on) }} · {{ bill.recurrence === 'monthly' ? t('Bulanan') : t('Sekali bayar') }}</p>
                <p class="bill-meta">{{ categoryLabel(catalog.expense.find(c => c.id === bill.category_code)) }} · {{ t(noteAccounts.find(w => w.id === bill.account_code)?.label) }}</p>
                <div v-if="deleteCandidate?.id === bill.id" class="bill-delete-confirmation">
                  <p>{{ t('Hapus pengingat {name}?', { name: bill.name }) }}</p>
                  <div class="bill-actions">
                    <button class="bill-delete-cancel" type="button" :disabled="busy" @click="cancelDelete">{{ t('Batal') }}</button>
                    <button class="bill-action--delete" type="button" :disabled="busy" @click="runBillAction(deleteCandidate, 'delete')">{{ t('Hapus pengingat') }}</button>
                  </div>
                </div>
                <div v-else class="bill-actions bill-row-actions">
                  <template v-if="bill.status === 'pending'">
                    <button type="button" :disabled="busy || !ready" @click="open(bill)">{{ t("Ubah") }}</button>
                    <button class="bill-action--paid" type="button" :disabled="busy" @click="runBillAction(bill, 'paid')">{{ t("Tandai lunas") }}</button>
                  </template>
                  <button class="bill-action--delete" type="button" :disabled="busy" @click="requestDelete(bill, $event)">{{ t("Hapus") }}</button>
                </div>
                <p v-if="actionError?.id === bill.id" class="bill-action-error" role="alert">{{ t(actionError.message) }}</p>
              </li>
            </ul>
            <DashboardEmptyState v-else icon="receipt_long" :message="status === 'pending' ? 'Belum ada tagihan mendatang.' : 'Belum ada tagihan yang ditandai lunas.'" action-label="Tambah tagihan baru" :disabled="busy || !ready" @action="open()" />
          </CardPagination>
        </div>
      </div>
    </div>
    <BaseModal ref="editor" class="bill-dialog form-editor" aria-labelledby="bill-dialog-title" aria-describedby="bill-dialog-description" @close="restoreScroll">
      <FormModalHeader
        id-prefix="bill-dialog"
        :title="editing ? t('Ubah tagihan') : t('Tambah tagihan')"
        :description="t('Atur pengingat agar tagihan tidak terlewat.')"
        icon="receipt_long"
        :close-label="editing ? t('Tutup ubah tagihan') : t('Tutup tambah tagihan')"
        :busy="busy"
        @close="close"
      />
      <form class="form-editor__form" :aria-busy="busy" @submit.prevent="submit">
        <div class="form-editor__fields">
          <fieldset class="form-editor__fieldset" :disabled="busy">
            <label class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>{{ t('Nama tagihan') }}</span>
              <input v-model="draft.name" :placeholder="t('Contoh: Internet rumah')" maxlength="80" required autofocus>
            </label>
            <div class="form-editor__amount-panel form-editor__amount-panel--with-option">
              <label class="form-editor__field-label" for="bill-amount"><span class="material-symbols-outlined" aria-hidden="true">payments</span>{{ t('Nominal (Rp)') }}</label>
              <RupiahInput id="bill-amount" class="form-editor__amount-input" :model-value="draft.amount" :aria-label="t('Nominal (Rp)')" :min-amount="1" required @update:model-value="draft.amount = $event === '' ? NaN : Number($event)" />
              <label class="bill-estimate">
                <input v-model="draft.estimated" type="checkbox">
                <span>{{ t('Nominal perkiraan') }}</span>
              </label>
            </div>
            <label class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">calendar_today</span>{{ t('Jatuh tempo') }}</span>
              <input v-model="draft.due_on" type="date" min="1900-01-01" max="9998-12-31" required>
            </label>
            <label class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">repeat</span>{{ t('Pengulangan') }}</span>
              <span class="form-editor__select">
                <select v-model="draft.recurrence" :aria-describedby="draft.recurrence === 'monthly' ? 'bill-repeat-help' : undefined">
                  <option value="once">{{ t('Sekali bayar') }}</option>
                  <option value="monthly">{{ t('Bulanan') }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
            </label>
            <p v-if="draft.recurrence === 'monthly'" id="bill-repeat-help" class="bill-repeat-help">
              <span class="material-symbols-outlined" aria-hidden="true">info</span>
              <span>{{ t('Pengingat bulan berikutnya dibuat saat tagihan ini ditandai lunas. Tanggal akhir bulan menyesuaikan kalender.') }}</span>
            </p>
            <label class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">category</span>{{ t('Kategori pengeluaran') }}</span>
              <span class="form-editor__select">
                <select v-model="draft.category_code" required>
                  <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ categoryLabel(c) }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
            </label>
            <label class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>{{ t('Dompet pembayaran') }}</span>
              <span class="form-editor__select">
                <select v-model="draft.account_code" required>
                  <option v-for="wallet in walletOptions" :key="wallet.id" :value="wallet.id">{{ t(wallet.label) }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
            </label>
            <p v-if="formError" class="form-editor__error" role="alert" tabindex="-1">{{ t(formError) }}</p>
            <div v-if="discard" class="discard-prompt">
              <p role="alert">{{ t('Buang perubahan yang belum disimpan?') }}</p>
              <div class="bill-discard-actions">
                <button class="secondary bill-continue" type="button" @click="continueEditing">{{ t('Lanjut edit') }}</button>
                <button class="bill-discard" type="button" @click="editor?.close()">{{ t('Buang perubahan') }}</button>
              </div>
            </div>
          </fieldset>
        </div>
        <footer class="form-editor__footer">
          <div class="form-editor__footer-actions">
            <button class="secondary" type="button" :disabled="busy" @click="close">{{ t('Batal') }}</button>
            <button class="primary" type="submit" :disabled="busy">
              <span class="material-symbols-outlined" aria-hidden="true">check</span>
              {{ busy ? t('Menyimpan…') : t('Simpan tagihan') }}
            </button>
          </div>
        </footer>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.bills-card { display: flex; flex-direction: column; min-width: 0; color: var(--ink); }
.bill-content { display: flex; flex: 1; flex-direction: column; }
.bill-panels { display: grid; flex: 1; grid-template-columns: minmax(0, 1fr); }
.bill-list-panel { display: flex; flex-direction: column; grid-area: 1 / 1; }
.bill-list-panel[inert] { display: none; }
.bill-list-panel > :deep(.paginated-card) { display: flex; flex: 1; flex-direction: column; }
@media (max-width: 640px) {
  .bill-panels {
    flex: none;
    min-height: 24rem;
  }
  .bill-list-panel[inert] {
    display: flex;
    visibility: hidden;
  }
}
.add-bill-button { display: inline-flex; align-items: center; gap: .4rem; padding: .65rem .9rem; border: 0; border-radius: .65rem; font-size: .78rem; font-weight: 800; box-shadow: 0 .3rem .7rem rgb(70 48 115 / 18%); }
.add-bill-button .material-symbols-outlined { font-size: 1.1rem; }
.add-bill-button:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.section-heading, .bill-title, .bill-actions { display: flex; align-items: center; justify-content: space-between; gap: .5rem; flex-wrap: wrap; }
h2 { margin: 0; font-size: 1rem; }
p { font-size: .8rem; line-height: 1.6; }
.explanation, .bill-meta { color: var(--muted); }
.bill-total small { display: block; }
.bill-reminders { display: grid; gap: .5rem; margin-top: .75rem; }
.bill-reminder {
  display: flex;
  align-items: center;
  gap: .5rem;
  margin: 0;
  padding: .65rem .75rem;
  border-inline-start: .25rem solid currentColor;
  border-radius: .65rem;
  font-size: .875rem;
  font-weight: 800;
  line-height: 1.4;
}
.bill-reminder .material-symbols-outlined { font-size: 1.125rem; }
.bill-reminder--overdue { color: #a5243a; background: #fff0f2; }
.bill-reminder--upcoming { color: #754300; background: #fff4d8; }
:global(html.theme-dark) .bill-reminder--overdue { color: #ffc6d0; background: #492531; }
:global(html.theme-dark) .bill-reminder--upcoming { color: #ffe0a0; background: #402e17; }
button { padding: .5rem .65rem; min-height: 2.75rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .8rem; cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
.bill-notice {
  margin: .75rem 0 0;
  overflow-wrap: anywhere;
  padding: .5rem .75rem;
  border-radius: .65rem;
  color: var(--teal-dark);
  background: var(--teal-pale);
}
.bill-paid-status { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.reminder-list { list-style: none; padding: 0; margin: 1rem 0 0; }
.reminder-item { padding: 1rem 0; border-bottom: 1px solid var(--line); }
.bill-title strong { font-size: .875rem; overflow-wrap: anywhere; }
.reminder-item p { margin: .4rem 0; }
.bill-actions { justify-content: flex-end; }
.bill-row-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  inline-size: min(100%, 22rem);
  margin-inline-start: auto;
}
.bill-row-actions > button { min-inline-size: 0; overflow-wrap: anywhere; }
.bill-row-actions > button:only-child { grid-column: -2 / -1; }
.reminder-item button {
  border-color: var(--teal);
  color: var(--teal-dark);
  font-size: .75rem;
  font-weight: 700;
}
.reminder-item .bill-action--paid { background: var(--teal-pale); }
.reminder-item .bill-action--delete {
  border-color: var(--danger);
  color: color-mix(in srgb, var(--danger) 70%, var(--ink));
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
}
.bill-delete-confirmation {
  padding: .5rem .75rem;
  border: 1px solid var(--line);
  border-radius: .65rem;
}
.bill-delete-confirmation p { overflow-wrap: anywhere; }
.reminder-item .bill-delete-cancel { border-color: var(--line); color: var(--ink); }
.bill-action-error { color: color-mix(in srgb, var(--danger) 70%, var(--ink)); overflow-wrap: anywhere; }
@media (max-width: 640px) {
  .bill-reminder { font-size: .75rem; }
  .bill-title strong { font-size: .8125rem; }
  .reminder-item button { font-size: .6875rem; }
}
@media (min-width: 64rem) {
  .bill-reminder--overdue { font-size: .8125rem; }
}
.bill-status { font-size: .7rem; border-radius: .4rem; padding: .25rem .5rem; }
.late { background: #7f1d1d; color: #fff; }.today { background: #9a3412; color: #fff; }.soon { background: #fde68a; color: #422006; }.paid { background: #065f46; color: #fff; }
.bill-estimate {
  display: flex;
  min-height: 3rem;
  align-items: center;
  gap: .55rem;
  padding: .5rem .7rem;
  border: 1px solid var(--line);
  border-radius: .75rem;
  background: var(--surface);
  font-size: .75rem;
  font-weight: 700;
  cursor: pointer;
}
.bill-estimate input { flex: none; width: 1rem; height: 1rem; margin: 0; accent-color: var(--teal); }
.bill-estimate span { min-width: 0; overflow-wrap: anywhere; }
.bill-repeat-help, .discard-prompt {
  margin: 0;
  padding: .7rem .85rem;
  border: 1px solid var(--line);
  border-radius: .75rem;
  overflow-wrap: anywhere;
}
.bill-repeat-help { display: flex; align-items: flex-start; gap: .55rem; color: var(--teal-dark); background: var(--teal-soft); }
.bill-repeat-help .material-symbols-outlined { font-size: 1rem; margin-top: .15rem; }
.discard-prompt {
  border-color: color-mix(in srgb, var(--danger) 40%, var(--line));
  background: color-mix(in srgb, var(--danger) 7%, var(--surface));
}
.discard-prompt p { margin: 0 0 .6rem; font-weight: 750; }
.bill-discard-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.bill-discard { border-color: var(--danger); color: var(--danger); font-weight: 750; }
.bill-discard:hover { background: color-mix(in srgb, var(--danger) 12%, var(--surface)); }
:is(button,input,select):focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
</style>
