<script setup lang="ts">

import BaseModal from './BaseModal.vue'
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
const visible = computed(() => tab.value === 'pending' ? pending.value : sortBills(items.value.filter(b => b.status === 'paid')).reverse())
const total = computed(() => pending.value.reduce((sum, bill) => sum + bill.amount, 0))
const urgent = computed(() => pending.value.filter(b => billStatus(b, props.today).tone !== 'normal').length)
const editor = ref<InstanceType<typeof BaseModal> | null>(null)
const confirmation = ref<InstanceType<typeof BaseModal> | null>(null)
const editing = ref<Bill>()
const selected = ref<Bill>()
const action = ref<'paid' | 'delete'>('paid')
const notice = ref('')
const formError = ref('')
const actionError = ref('')
const discard = ref(false)
const draft = ref<BillDraft>({ name: '', amount: NaN, estimated: false, due_on: props.today, recurrence: 'once', category_code: 'bills', account_code: 'bank' })
let initial = ''
let previousOverflow: string | undefined
function showDialog(dialog: InstanceType<typeof BaseModal> | null) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  if (previousOverflow === undefined) previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
}
function restoreScroll() {
  if (editor.value?.open || confirmation.value?.open || previousOverflow === undefined) return
  document.body.style.overflow = previousOverflow
  previousOverflow = undefined
}
function closeDialogs() {
  editor.value?.close()
  confirmation.value?.close()
  restoreScroll()
}
const walletOptions = computed(() => noteAccounts.filter(w => w.id !== 'savings' && (props.activeAccounts.includes(w.id) || w.id === editing.value?.account_code)))
const categoryOptions = computed(() => props.catalog.expense.filter(c => !c.archived || c.id === editing.value?.category_code))
function open(bill?: Bill) {
  editing.value = bill ? { ...bill } : undefined
  draft.value = bill ? { name: bill.name, amount: bill.amount, estimated: bill.estimated, due_on: bill.due_on, recurrence: bill.recurrence, category_code: bill.category_code, account_code: bill.account_code }
    : { name: '', amount: NaN, estimated: false, due_on: props.today, recurrence: 'once', category_code: categoryOptions.value.find(c => c.id === 'bills')?.id ?? categoryOptions.value[0]?.id ?? '', account_code: walletOptions.value[0]?.id ?? '' }
  initial = JSON.stringify(draft.value); formError.value = ''; discard.value = false
  showDialog(editor.value)
}
function close() {
  if (busy.value) return
  if (JSON.stringify(draft.value) !== initial) {
    discard.value = true
    nextTick(() => editor.value?.querySelector('.discard-prompt')?.scrollIntoView({ block: 'nearest' }))
  }
  else editor.value?.close()
}
async function submit() {
  formError.value = ''
  try {
    if (!categoryOptions.value.some(c => c.id === draft.value.category_code) || !walletOptions.value.some(w => w.id === draft.value.account_code)) throw new Error('Pilih kategori dan dompet yang tersedia.')
    if (await save(draft.value, editing.value)) { editor.value?.close(); notice.value = 'Pengingat tagihan tersimpan.' }
  } catch (reason) { formError.value = (reason as Error).message }
}
function ask(bill: Bill, next: 'paid' | 'delete') {
  selected.value = { ...bill }; action.value = next; actionError.value = ''; showDialog(confirmation.value)
}
async function confirm() {
  if (!selected.value) return
  try {
    const success = action.value === 'paid' ? await complete(selected.value) : await remove(selected.value)
    if (success) { confirmation.value?.close(); notice.value = action.value === 'paid' ? 'Ditandai lunas. Saldo dan catatan pengeluaran tidak berubah.' : 'Pengingat dihapus.' }
  } catch (reason) { actionError.value = (reason as Error).message }
}
watch(owner, () => { closeDialogs(); notice.value = ''; tab.value = 'pending' })
onBeforeUnmount(closeDialogs)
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
    <p v-else-if="loading" role="status">{{ t("Memuat tagihan...") }}</p>
    <div v-show="!loading && !error" class="bill-content">
      <p v-if="notice" role="status">{{ t(notice) }}</p>
      <p v-if="urgent" class="bill-reminder" role="status"><span aria-hidden="true">⚠</span> {{ urgent }} {{ t("tagihan terlambat atau jatuh tempo dalam 3 hari.") }}</p>
      <p class="bill-total">{{ t("Total belum lunas:") }} <strong>{{ formatRupiah(total) }}</strong><small v-if="pending.some(b => b.estimated)">{{ t("Termasuk nominal perkiraan.") }}</small></p>
      <BillStatusTabs v-model="tab" />
      <div id="bill-list-panel" class="bill-list-panel" role="tabpanel" :aria-labelledby="tab === 'pending' ? 'bill-pending-tab' : 'bill-paid-tab'" tabindex="0">
      <CardPagination :items="visible" :page-size="2" :label="t('Tagihan Mendatang')" :reset-key="owner + tab" v-slot="{ items: bills }">
        <ul v-if="bills.length" class="reminder-list">
          <li v-for="bill in bills" :key="bill.id" class="reminder-item">
            <div class="bill-title"><strong>{{ bill.name }}</strong><span class="bill-status" :class="billStatus(bill, today).tone">{{ t(billStatus(bill, today, locale).label) }}</span></div>
            <p>{{ formatRupiah(bill.amount) }}{{ bill.estimated ? t(' (perkiraan)') : '' }}</p>
            <p class="bill-meta">{{ new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(bill.due_on + 'T12:00:00')) }} · {{ bill.recurrence === 'monthly' ? t('Bulanan') : t('Sekali bayar') }}</p>
            <p class="bill-meta">{{ categoryLabel(catalog.expense.find(c => c.id === bill.category_code)) }} · {{ t(noteAccounts.find(w => w.id === bill.account_code)?.label) }}</p>
            <div class="bill-actions"><template v-if="bill.status === 'pending'"><button type="button" :disabled="busy || !ready" @click="open(bill)">{{ t("Ubah") }}</button><button type="button" :disabled="busy" @click="ask(bill, 'paid')">{{ t("Tandai lunas") }}</button></template><button type="button" :disabled="busy" @click="ask(bill, 'delete')">{{ t("Hapus") }}</button></div>
          </li>
        </ul>
        <DashboardEmptyState v-else icon="receipt_long" :message="tab === 'pending' ? 'Belum ada tagihan mendatang.' : 'Belum ada tagihan yang ditandai lunas.'" action-label="Tambah tagihan baru" :disabled="busy || !ready" @action="open()" />
      </CardPagination>
      </div>
    </div>
    <BaseModal ref="editor" class="bill-dialog bill-editor" :aria-label="editing ? t('Ubah tagihan') : t('Tambah tagihan')" @close="restoreScroll">
      <header class="bill-header"><h2>{{ editing ? t('Ubah tagihan') : t('Tambah tagihan') }}</h2></header>
      <form class="bill-form" :aria-busy="busy" @submit.prevent="submit">
        <div class="bill-fields">
        <fieldset :disabled="busy"><label>{{ t("Nama tagihan") }}<input v-model="draft.name" maxlength="80" required autofocus></label>
        <label>{{ t("Nominal (Rp)") }}<RupiahInput :model-value="draft.amount" :aria-label="t('Nominal (Rp)')" :min-amount="1" required @update:model-value="draft.amount = $event === '' ? NaN : Number($event)" /></label>
        <label class="check"><input v-model="draft.estimated" type="checkbox">{{ t("Nominal perkiraan") }}</label>
        <label>{{ t("Jatuh tempo") }}<input v-model="draft.due_on" type="date" min="1900-01-01" max="9998-12-31" required></label>
        <label>{{ t("Pengulangan") }}<select v-model="draft.recurrence"><option value="once">{{ t("Sekali bayar") }}</option><option value="monthly">{{ t("Bulanan") }}</option></select></label>
        <label>{{ t("Kategori pengeluaran") }}<select v-model="draft.category_code" required><option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ categoryLabel(c) }}</option></select></label>
        <label>{{ t("Dompet pembayaran") }}<select v-model="draft.account_code" required><option v-for="wallet in walletOptions" :key="wallet.id" :value="wallet.id">{{ t(wallet.label) }}</option></select></label>
        <p v-if="draft.recurrence === 'monthly'">{{ t("Pengingat bulan berikutnya dibuat saat tagihan ini ditandai lunas. Tanggal akhir bulan menyesuaikan kalender.") }}</p>
        <p v-if="formError" role="alert">{{ t(formError) }}</p>
        <div v-if="discard" class="discard-prompt" role="alert"><p>{{ t("Buang perubahan yang belum disimpan?") }}</p><button type="button" @click="editor?.close()">{{ t("Buang perubahan") }}</button><button type="button" @click="discard = false">{{ t("Lanjut edit") }}</button></div>
        </fieldset>
        </div>
        <footer class="bill-footer bill-actions"><button type="button" :disabled="busy" @click="close">{{ t("Batal") }}</button><button type="submit" :disabled="busy">{{ busy ? t('Menyimpan…') : t('Simpan tagihan') }}</button></footer>
      </form>
    </BaseModal>
    <BaseModal ref="confirmation" class="bill-dialog" :aria-label="action === 'paid' ? t('Konfirmasi lunas') : t('Hapus tagihan')" @close="restoreScroll">
      <h2>{{ action === 'paid' ? t('Tandai lunas?') : t('Hapus pengingat?') }}</h2><p>{{ selected?.name }}</p>
      <p>{{ action === 'paid' ? t('Ini hanya mengubah status pengingat. Saldo dan catatan pengeluaran tidak berubah.') : t('Pengingat ini akan dihapus. Saldo dompet tidak berubah.') }}</p>
      <p v-if="action === 'paid' && selected?.recurrence === 'monthly'">{{ t("Pengingat bulan berikutnya akan dibuat otomatis.") }}</p>
      <p v-if="actionError" role="alert">{{ t(actionError) }}</p>
      <div class="bill-actions"><button type="button" :disabled="busy" @click="confirmation?.close()">{{ t("Batal") }}</button><button type="button" :disabled="busy" @click="confirm">{{ busy ? t('Menyimpan…') : action === 'paid' ? t('Ya, tandai lunas') : t('Ya, hapus') }}</button></div>
    </BaseModal>
  </section>
</template>

<style scoped>
.bills-card { display: flex; flex-direction: column; min-width: 0; color: var(--ink); }
.bill-content { display: flex; flex: 1; flex-direction: column; }
.bill-list-panel { display: flex; flex: 1; flex-direction: column; }
.bill-list-panel > :deep(.paginated-card) { display: flex; flex: 1; flex-direction: column; }
.bill-list-panel :deep(.card-pagination) { margin-top: auto; }
.add-bill-button { display: inline-flex; align-items: center; gap: .4rem; padding: .65rem .9rem; border: 0; border-radius: .65rem; font-size: .78rem; font-weight: 800; box-shadow: 0 .3rem .7rem rgb(70 48 115 / 18%); }
.add-bill-button .material-symbols-outlined { font-size: 1.1rem; }
.add-bill-button:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.section-heading, .bill-title, .bill-actions { display: flex; align-items: center; justify-content: space-between; gap: .5rem; flex-wrap: wrap; }
h2 { margin: 0; font-size: 1rem; }
p { font-size: .8rem; line-height: 1.6; }
.explanation, .bill-meta { color: var(--muted); }
.bill-total small { display: block; }
.bill-reminder { padding: .75rem; border: 1px solid var(--warning); border-radius: .5rem; }
:deep(.card-pagination) { border-top: 0; padding-top: 0; }
button { padding: .5rem .65rem; min-height: 2.75rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .8rem; cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
.reminder-list { list-style: none; padding: 0; margin: 1rem 0 0; }
.reminder-item { padding: 1rem 0; border-bottom: 1px solid var(--line); }
.bill-title strong { overflow-wrap: anywhere; }
.reminder-item p { margin: .4rem 0; }
.bill-actions { justify-content: flex-end; }
.bill-status { font-size: .7rem; border-radius: .4rem; padding: .25rem .5rem; }
.late { background: #7f1d1d; color: #fff; }.today { background: #9a3412; color: #fff; }.soon { background: #fde68a; color: #422006; }.paid { background: #065f46; color: #fff; }
.bill-dialog { overflow-y: auto; border: 1px solid var(--line); border-radius: 1rem; padding: 1.5rem; background: var(--surface); color: var(--ink); }
.bill-dialog::backdrop { background: rgb(0 0 0 / 55%); }
.bill-editor { padding: 0; overflow: hidden; }
.bill-editor[open] { display: flex; flex-direction: column; }
.bill-header { flex: none; padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--line); }
.bill-form { display: flex; flex-direction: column; min-height: 0; }
.bill-fields { min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; padding: 1.25rem 1.5rem; }
.bill-footer { flex: none; padding: 1rem 1.5rem; border-top: 1px solid var(--line); background: var(--surface); }
fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: .9rem; }
label { display: grid; gap: .35rem; font-size: .85rem; }
input, select { min-width: 0; padding: .65rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); color: var(--ink); font: inherit; }
.check { display: flex; align-items: center; }
:is(button,input,select):focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
@media (max-width: 600px) {
  .bill-editor { --modal-gutter: 0px; margin: auto 0 0; border-bottom: 0; border-radius: 1.4rem 1.4rem 0 0; }
  .bill-header, .bill-fields { padding: 1rem 1.1rem; }
  .bill-footer { padding: .9rem 1.1rem max(.9rem, env(safe-area-inset-bottom)); }
}
</style>
