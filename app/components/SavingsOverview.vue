<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import FormModalHeader from './FormModalHeader.vue'
import NumberedPagination from './NumberedPagination.vue'
import SavingsFocusBanner from './SavingsFocusBanner.vue'
import SavingsHistory from './SavingsHistory.vue'
import SavingsReminderPanel from './SavingsReminderPanel.vue'
import type { CategoryCatalog } from '~/utils/categories'
import { formatRupiah } from '~/utils/currency'
import { reportRupiahValidity } from '~/utils/rupiahInput'
import { localDate, maxNoteAmount, noteAccounts } from '~/utils/notes'
import { goalBalance, savingsIcons, summarizeSavings, type SavingsGoal, type GoalDraft } from '~/utils/savings'
const { t, locale } = useAppLanguage()

const props = defineProps<{ getCategories: () => CategoryCatalog; today: string }>()
const { data, ready, error, balances, save, transfer, depositForGoals, status } = useSavings(props.getCategories)
const summary = computed(() => summarizeSavings(data.value, props.today))
const targetTabs = [
  { id: 'active', label: 'Aktif' },
  { id: 'completed', label: 'Tercapai' },
  { id: 'archived', label: 'Arsip' },
] as const
const filter = ref<(typeof targetTabs)[number]['id']>('active')
const selected = ref('')
const detail = computed(() => summary.value.goals.find(goal => goal.id === selected.value))
const targetGroups = computed(() => {
  const active = summary.value.goals.filter(goal => !goal.archived)
  return { active, completed: active.filter(goal => goal.complete), archived: summary.value.goals.filter(goal => goal.archived) }
})
const visible = computed(() => targetGroups.value[filter.value])
const pageSize = 9
function paginate<T>(items: () => T[], resetKey: () => string) {
  const page = ref(1)
  const pageCount = computed(() => Math.max(1, Math.ceil(items().length / pageSize)))
  const currentPage = computed(() => Math.min(page.value, pageCount.value))
  const pageItems = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return items().slice(start, start + pageSize)
  })
  watch(resetKey, () => { page.value = 1 })
  watch(pageCount, count => { page.value = Math.min(page.value, count) })
  return { page, pageCount, currentPage, pageItems }
}
const { page: targetPage, pageCount: targetPageCount, currentPage: currentTargetPage, pageItems: pagedTargets } =
  paginate(() => visible.value, () => filter.value)
const { data: settings } = useSettings()
const activeReminderGoals = computed(() => targetGroups.value.active.filter(goal => !goal.complete))
const reminders = computed(() => settings.value.reminders.savings ? activeReminderGoals.value.filter(goal => goal.reminderDue) : [])
const upcomingDeadlineDays = 30
const focusGoal = computed(() => {
  const goals = summary.value.goals.filter(goal => !goal.archived)
  const lastDay = new Date(props.today + 'T12:00:00')
  lastDay.setDate(lastDay.getDate() + upcomingDeadlineDays)
  const until = localDate(lastDay)
  const closest = goals
    .filter(goal => !goal.complete && goal.deadline >= props.today && goal.deadline <= until)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0]
  return closest
    ?? reminders.value[0]
    ?? goals.find(goal => !goal.complete)
    ?? goals[0]
})
const historyGoal = ref('')
function selectGoal(goal: SavingsGoal) {
  selected.value = goal.id
  historyGoal.value = goal.id
}
async function openFocusDetails() {
  if (!focusGoal.value) return
  selectGoal(focusGoal.value)
  await nextTick()
  document.getElementById('notification-goal-detail')?.focus()
}

const route = useRoute()
const router = useRouter()
onMounted(() => watch([() => route.query.goal, ready], async () => {
  const id = route.query.goal
  if (typeof id !== 'string' || !ready.value) return
  const goal = summary.value.goals.find(item => item.id === id)
  if (goal) selectGoal(goal)
  const query = { ...route.query }; delete query.goal
  await router.replace({ query })
  await nextTick()
  document.getElementById('notification-goal-detail')?.focus()
}, { immediate: true, flush: 'post' }))
watch(detail, goal => { if (!goal) selected.value = '' })
const wallets = computed(() => noteAccounts.filter(item => ['cash', 'bank', 'ewallet'].includes(item.id) && settings.value.activeAccounts.includes(item.id)))
const editor = ref<InstanceType<typeof BaseModal> | null>(null)
const createTargetButton = ref<HTMLButtonElement | null>(null)
const kind = ref<'goal' | 'deposit' | 'reminder-deposit' | 'withdraw' | 'archive' | 'restore' | 'delete'>('goal')
const isTransfer = computed(() => kind.value === 'deposit' || kind.value === 'reminder-deposit' || kind.value === 'withdraw')
const original = ref<SavingsGoal>()
const usesFormEditor = computed(() => isTransfer.value || kind.value === 'goal')
const formDescription = computed(() => {
  if (kind.value === 'goal') return original.value
    ? 'Sesuaikan nominal, tenggat, dan pengingat targetmu.'
    : 'Tentukan tujuan, nominal, dan jadwal menabungmu.'
  if (kind.value === 'withdraw') return 'Pindahkan dana dari target tabungan ke dompet pilihanmu.'
  return 'Sisihkan dana dari dompet ke target tabungan.'
})
const reminderDrafts = ref<{ goal: SavingsGoal; amount: string }[]>([])
const name = ref('')
const target = ref('')
const icon = ref('savings')
const deadline = ref('')
const reminderDay = ref(0)
const amount = ref('')
const account = ref('cash')
const description = ref('')
const saving = ref(false)
const formError = ref('')
const notice = ref('')
const discard = ref(false)
const withdrawalConfirmed = ref(false)
let initial = ''
let oldOverflow = ''
let opener: HTMLElement | null = null
const snapshot = () => JSON.stringify([name.value, target.value, icon.value, deadline.value, reminderDay.value, amount.value, account.value, description.value, reminderDrafts.value.map(item => item.amount)])
const title = computed(() => kind.value === 'goal' ? original.value ? 'Ubah Target' : 'Buat Target' : ({ deposit: 'Tambah Tabungan', 'reminder-deposit': 'Tambah Tabungan', withdraw: 'Tarik Dana', archive: 'Arsipkan Target', restore: 'Aktifkan Target', delete: 'Hapus Target' })[kind.value])
const parseMoney = (value: string) => /^\d+$/.test(value) ? Number(value) : NaN
const isValidAmount = (value: number) => Number.isSafeInteger(value) && value > 0 && value <= maxNoteAmount
const amountNumber = computed(() => parseMoney(amount.value))
const validAmount = computed(() => isValidAmount(amountNumber.value))
const invalidAmountMessage = 'Isi nominal rupiah bulat mulai Rp1.'
watch(validAmount, valid => {
  if (valid && formError.value === invalidAmountMessage) formError.value = ''
})
const available = computed(() => kind.value === 'withdraw' ? goalBalance(data.value, original.value?.id ?? '') : balances.value[account.value] ?? 0)
const moneyError = computed(() => validAmount.value && amountNumber.value > available.value ? kind.value === 'withdraw' ? 'Dana target tidak cukup untuk penarikan ini.' : 'Saldo dompet sumber tidak cukup.' : '')
const reminderDeposits = computed(() => reminderDrafts.value.map(({ goal, amount }) => ({ goal, amount: parseMoney(amount) })))
const reminderTotal = computed(() => reminderDeposits.value.reduce((total, item) => total + (isValidAmount(item.amount) ? item.amount : 0), 0))
const reminderError = computed(() => {
  if (!wallets.value.some(wallet => wallet.id === account.value)) return 'Pilih dompet sumber yang aktif.'
  if (reminderTotal.value > available.value) return 'Saldo dompet sumber tidak cukup untuk total setoran.'
  return ''
})
const canSaveReminders = computed(() =>
  reminderDeposits.value.length > 0 && reminderDeposits.value.every(item => isValidAmount(item.amount)) && !reminderError.value)
const submitLabel = computed(() => {
  if (saving.value) return 'Menyimpan...'
  switch (kind.value) {
    case 'goal': return 'Simpan Target'
    case 'deposit':
    case 'reminder-deposit': return 'Simpan Setoran'
    case 'withdraw': return withdrawalConfirmed.value ? 'Konfirmasi Penarikan' : 'Lanjut Penarikan'
    case 'delete': return 'Ya, Hapus Target'
    case 'archive': return 'Ya, Arsipkan'
    case 'restore': return 'Ya, Aktifkan'
  }
})
const depositGoal = computed(() => {
  const snapshot = original.value
  if (kind.value !== 'deposit' || !snapshot) return
  const current = summary.value.goals.find(goal => goal.id === snapshot.id)
  if (!current || current.revision !== snapshot.revision || current.archived) return
  return current
})
const depositPresets = computed(() => {
  const goal = depositGoal.value
  if (!goal) return []
  const limit = goal.remaining > 0 ? Math.min(goal.remaining, available.value) : available.value
  const options = [25_000, 50_000, 100_000].filter(option => option <= limit)
  if (!options.length && Number.isSafeInteger(limit) && limit > 0) options.push(limit)
  return options
})
const depositPreview = computed(() => {
  const goal = depositGoal.value
  if (!goal || !validAmount.value || moneyError.value) return
  const balance = goal.balance + amountNumber.value
  const remaining = Math.max(0, goal.target - balance)
  const progress = Math.min(100, Math.floor(balance / goal.target * 100))
  return { progress, remaining }
})
const deleteBlocked = computed(() => kind.value === 'delete' && original.value && goalBalance(data.value, original.value.id) > 0)
watch([amount, account, description], () => { withdrawalConfirmed.value = false })
function dateLabel(date: string) { return new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date + 'T12:00:00')) }
function close() {
  if (!editor.value?.open) return
  editor.value.close(); document.body.style.overflow = oldOverflow
  const focus = opener?.isConnected ? opener : createTargetButton.value
  focus?.focus({ preventScroll: true })
}
function requestClose() {
  if (saving.value) return
  if (snapshot() !== initial) {
    discard.value = true
    if (usesFormEditor.value) nextTick(() => editor.value?.querySelector<HTMLButtonElement>('.savings-form-continue')?.focus())
  }
  else close()
}
async function open(next: typeof kind.value, goal?: SavingsGoal, suggestion?: Pick<GoalDraft, 'name' | 'icon'>, drafts: typeof reminderDrafts.value = []) {
  kind.value = next; original.value = goal ? { ...goal } : undefined
  reminderDrafts.value = drafts
  name.value = goal?.name ?? suggestion?.name ?? ''
  target.value = goal ? String(goal.target) : ''
  icon.value = goal?.icon ?? suggestion?.icon ?? 'savings'
  deadline.value = goal?.deadline ?? ''; reminderDay.value = goal?.reminderDay ?? 0
  amount.value = ''; account.value = wallets.value.some(wallet => wallet.id === 'cash') ? 'cash' : wallets.value[0]?.id ?? ''; description.value = ''
  formError.value = ''; discard.value = false; withdrawalConfirmed.value = false; initial = snapshot()
  opener = document.activeElement as HTMLElement
  oldOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  await nextTick()
  editor.value?.showModal()
  editor.value?.querySelector<HTMLInputElement>('input')?.focus()
}
function openReminderDeposit(goals: typeof reminders.value) {
  const drafts = goals.map(goal => ({ goal: { ...goal }, amount: goal.monthly === null ? '' : String(goal.monthly) }))
  return open('reminder-deposit', undefined, undefined, drafts)
}
async function submit(event: Event) {
  const form = event.currentTarget as HTMLFormElement
  if (saving.value || !ready.value || moneyError.value || deleteBlocked.value) return
  if (kind.value === 'reminder-deposit' && !canSaveReminders.value) return
  formError.value = ''
  if ((kind.value === 'deposit' || kind.value === 'withdraw') && !validAmount.value) { formError.value = invalidAmountMessage; return }
  if (!reportRupiahValidity(form)) return
  if (kind.value === 'withdraw' && !withdrawalConfirmed.value) {
    withdrawalConfirmed.value = true
    await nextTick()
    editor.value?.querySelector('#savings-withdrawal-confirmation')?.scrollIntoView({ block: 'nearest' })
    return
  }
  saving.value = true
  try {
    if (kind.value === 'goal') {
      const draft: GoalDraft = { name: name.value, target: parseMoney(target.value), icon: icon.value, deadline: deadline.value, reminderDay: reminderDay.value }
      await save(draft, original.value)
      if (!original.value) filter.value = 'active'
      notice.value = original.value ? 'Target berhasil diperbarui.' : 'Target berhasil dibuat.'
    } else if (kind.value === 'reminder-deposit') {
      await depositForGoals(reminderDeposits.value, account.value)
      notice.value = 'Tabungan berhasil ditambahkan untuk ' + reminderDeposits.value.length + ' tujuan.'
    } else if (kind.value === 'deposit' || kind.value === 'withdraw') {
      await transfer(original.value!, { direction: kind.value, amount: amountNumber.value, account: account.value, description: description.value })
      notice.value = kind.value === 'deposit' ? 'Tabungan berhasil ditambahkan.' : 'Dana berhasil dikembalikan ke dompet.'
    } else {
      await status(original.value!, kind.value)
      notice.value = kind.value === 'delete' ? 'Target dihapus. Riwayat tetap tersimpan.' : kind.value === 'archive' ? 'Target diarsipkan.' : 'Target aktif kembali.'
    }
    close()
  } catch (reason) { formError.value = reason instanceof Error ? reason.message : 'Perubahan belum tersimpan.' }
  finally { saving.value = false }
}
onBeforeUnmount(close)
</script>

<template>
  <section class="savings-page">
    <header class="savings-heading">
      <div class="savings-heading__eyebrow-row"><p class="eyebrow">{{ t("Sedikit demi sedikit, jadi berarti") }}</p><div class="savings-heading__date"><slot name="date" /></div></div>
      <div class="savings-heading__main">
        <div class="savings-heading__intro"><h2>{{ t("Tabungan") }}</h2><p>{{ t("Wujudkan tujuanmu dengan dana yang disisihkan.") }}</p></div>
        <aside class="savings-transfer-note" role="note" :aria-label="t('Informasi setoran dan penarikan')">
          <span class="material-symbols-outlined" aria-hidden="true">info</span>
          <p><strong>{{ t("Setoran dan penarikan merupakan transfer internal.") }}</strong> {{ t("Total uang tetap sama dan tidak dihitung sebagai pemasukan atau pengeluaran.") }}</p>
        </aside>
        <button ref="createTargetButton" class="primary" :disabled="!ready" @click="open('goal')"><span class="material-symbols-outlined" aria-hidden="true">add</span>{{ t("Buat Target") }}</button>
      </div>
    </header>
    <p v-if="notice" class="success" role="status">{{ t(notice) }}</p>
    <p v-if="error" class="error" role="alert">{{ t(error) }}</p>
    <template v-if="ready">
      <div class="savings-summary" :aria-label="t('Ringkasan tabungan')">
        <article>
          <div class="savings-summary-label"><i class="material-symbols-outlined" aria-hidden="true">savings</i><span>{{ t("Total dana tabungan") }}</span></div>
          <strong>{{ formatRupiah(summary.total) }}</strong>
          <small>{{ t("Termasuk target yang diarsipkan") }}</small>
        </article>
        <article>
          <div class="savings-summary-label"><i class="material-symbols-outlined" aria-hidden="true">flag</i><span>{{ t("Target aktif") }}</span></div>
          <strong>{{ summary.active }}</strong>
          <small>{{ t("Masih dalam perjalanan") }}</small>
        </article>
        <article>
          <div class="savings-summary-label"><i class="material-symbols-outlined" aria-hidden="true">verified</i><span>{{ t("Target tercapai") }}</span></div>
          <strong>{{ summary.completed }}</strong>
          <small>{{ t("Setiap langkah patut dirayakan") }}</small>
        </article>
      </div>
      <SavingsFocusBanner
        v-if="!detail"
        :goal="focusGoal"
        @create="suggestion => open('goal', undefined, suggestion)"
        @deposit="focusGoal && open('deposit', focusGoal)"
        @details="openFocusDetails"
      />
      <SavingsReminderPanel
        v-if="activeReminderGoals.length"
        :goals="reminders"
        :active-goals="activeReminderGoals"
        :enabled="settings.reminders.savings"
        @deposit="openReminderDeposit"
      />
      <template v-if="detail">
        <button class="back-to-targets" type="button" @click="selected = ''"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span>{{ t("Semua target") }}</button>
        <article id="notification-goal-detail" class="goal-detail" tabindex="-1">
          <div class="goal-title"><span class="goal-icon material-symbols-outlined" aria-hidden="true">{{ detail.icon }}</span><div><h3>{{ detail.name }}</h3><p>{{ detail.archived ? t('Diarsipkan') : detail.complete ? t('Target tercapai!') : detail.overdue ? t('Tenggat terlewati') : t('Sedang ditabung') }}</p></div></div>
          <strong class="large-amount">{{ formatRupiah(detail.balance) }}</strong><p class="muted">{{ t("dari target") }} {{ formatRupiah(detail.target) }}</p>
          <progress :value="detail.progress" max="100" :aria-label="t('Progres ') + detail.name">{{ detail.progress }}%</progress>
          <p>{{ detail.progress }}{{ t("% · Sisa") }} {{ formatRupiah(detail.remaining) }}</p>
          <p class="muted">{{ detail.deadline ? t('Tenggat ') + dateLabel(detail.deadline) : t('Tanpa tenggat waktu') }}</p>
          <p v-if="detail.monthly !== null && !detail.complete" class="estimate">{{ detail.overdue ? t('Tenggat terlewati. Sisa yang perlu disisihkan:') : t('Perkiraan setoran per bulan:') }} <strong>{{ formatRupiah(detail.monthly) }}</strong></p>
          <p class="muted">{{ detail.reminderDay ? t('Pengingat setiap tanggal ') + detail.reminderDay + t(' saat aplikasi dibuka.') : t('Pengingat belum diaktifkan.') }}</p>
          <div class="actions">
            <template v-if="!detail.archived"><button class="primary" @click="open('deposit', detail)">{{ t("Tambah Tabungan") }}</button><button class="secondary" :disabled="detail.balance === 0" @click="open('withdraw', detail)">{{ t("Tarik Dana") }}</button><button class="secondary" @click="open('goal', detail)">{{ t("Ubah Target") }}</button><button v-if="detail.complete" class="secondary" @click="open('archive', detail)">{{ t("Arsipkan Target") }}</button></template>
            <button v-else class="primary" @click="open('restore', detail)">{{ t("Aktifkan Target") }}</button>
            <button class="danger-button" @click="open('delete', detail)">{{ t("Hapus Target") }}</button>
          </div>
        </article>
      </template>
      <template v-else>
        <div class="target-filters" role="group" :aria-label="t('Status target')">
          <button
            v-for="item in targetTabs" :key="item.id" type="button"
            :aria-pressed="filter === item.id" @click="filter = item.id"
          >
            {{ t(item.label) }} <span class="target-count">{{ targetGroups[item.id].length }}</span>
          </button>
        </div>
        <p v-if="filter === 'completed'" class="target-tab-description" role="note">
          {{ t("Target otomatis masuk ke Tercapai saat dana terkumpul mencapai 100% atau lebih. Buka detail target untuk mengarsipkannya.") }}
        </p>
        <p v-else-if="filter === 'archived'" class="target-tab-description" role="note">
          {{ t("Target yang sudah tercapai dan kamu arsipkan tersimpan di sini. Dana dan riwayat tetap tersimpan. Buka detail target untuk mengaktifkannya kembali.") }}
        </p>
        <div v-if="visible.length" class="target-grid">
          <button v-for="goal in pagedTargets" :key="goal.id" class="target-card" type="button" :aria-label="t('Lihat target ') + goal.name" @click="selectGoal(goal)">
            <span class="goal-title">
              <span class="goal-icon material-symbols-outlined" aria-hidden="true">{{ goal.icon }}</span>
              <span class="badge" :class="{ 'badge--overdue': goal.overdue && !goal.archived }">{{ goal.archived ? t('Arsip') : goal.complete ? t('Tercapai') : goal.overdue ? t('Tenggat terlewati') : t('Dalam proses') }}</span>
            </span>
            <strong class="target-name">{{ goal.name }}</strong>
            <span class="target-totals">
              <strong class="target-amount">{{ formatRupiah(goal.balance) }}</strong>
              <span class="target-caption">{{ t("dari") }} {{ formatRupiah(goal.target) }}</span>
            </span>
            <progress :value="goal.progress" max="100" :aria-label="t('Progres ') + goal.name">{{ goal.progress }}%</progress>
            <span class="target-progress"><strong>{{ goal.progress }}%</strong><span>{{ t("Sisa") }} {{ formatRupiah(goal.remaining) }}</span></span>
            <span class="target-footer">
              <span v-if="goal.deadline" class="target-deadline">
                <span class="material-symbols-outlined" aria-hidden="true">calendar_month</span>{{ dateLabel(goal.deadline) }}
              </span>
              <span v-else>{{ t("Tanpa tenggat") }}</span>
              <strong v-if="goal.monthly !== null && !goal.complete">{{ formatRupiah(goal.monthly) }}{{ t("/bulan") }}</strong>
            </span>
          </button>
        </div>
        <div v-else class="savings-empty">
          <span class="material-symbols-outlined" aria-hidden="true">savings</span>
          <h3>{{ filter === 'active' ? t('Belum ada target aktif') : t('Belum ada target di sini') }}</h3>
          <template v-if="filter === 'active'">
            <p>{{ t("Buat target, lalu sisihkan dana dari dompetmu.") }}</p>
            <button class="primary" type="button" @click="open('goal')">{{ t("Buat target baru") }}</button>
          </template>
        </div>
        <NumberedPagination
          v-if="visible.length"
          show-numbers-on-mobile
          :page="currentTargetPage"
          :page-count="targetPageCount"
          :page-size="pageSize"
          :total="visible.length"
          :item-label="t('target')"
          navigation-label="Halaman target tabungan"
          @change="targetPage = $event"
        />
      </template>
    </template>
    <SavingsHistory v-if="ready || !error" v-model="historyGoal" :goals="data.goals" :movements="data.movements" :today="today" :ready="ready" @create-target="open('goal')" />
    <BaseModal
      ref="editor"
      :class="usesFormEditor ? 'form-editor' : 'savings-editor'"
      :aria-label="usesFormEditor ? undefined : t(title)"
      :aria-labelledby="usesFormEditor ? 'savings-form-title' : undefined"
      :aria-describedby="usesFormEditor ? 'savings-form-description' : undefined"
    >
      <FormModalHeader
        v-if="usesFormEditor"
        id-prefix="savings-form"
        :title="t(title)"
        :description="t(formDescription)"
        :icon="kind === 'goal' ? icon : kind === 'withdraw' ? 'account_balance_wallet' : 'savings'"
        :close-label="t('Tutup form tabungan')"
        :busy="saving"
        @close="requestClose"
      />
      <header v-else><h2>{{ t(title) }}</h2><button type="button" class="close-button" :aria-label="t('Tutup form tabungan')" :disabled="saving" @click="requestClose">×</button></header>
      <form :class="{ 'form-editor__form': usesFormEditor }" novalidate :aria-busy="saving" @submit.prevent="submit">
        <div :class="{ 'form-editor__fields': usesFormEditor }">
          <div :class="{ 'form-editor__fieldset': usesFormEditor }">
            <div v-if="kind === 'deposit' || kind === 'withdraw'" class="transfer-context">
              <span class="material-symbols-outlined" aria-hidden="true">{{ original?.icon || 'savings' }}</span>
              <div>
                <strong class="transfer-target">{{ original?.name }}</strong>
                <p>{{ t('Tanggal transaksi:') }} {{ dateLabel(today) }}</p>
              </div>
            </div>
            <label v-if="isTransfer" class="form-editor__field">
              <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>{{ kind === 'withdraw' ? t('Dompet tujuan') : t('Sumber dana') }}</span>
              <span class="form-editor__select">
                <select v-model="account" :disabled="saving">
                  <option v-for="wallet in wallets" :key="wallet.id" :value="wallet.id">{{ t(wallet.label) }} · {{ formatRupiah(balances[wallet.id] ?? 0) }}</option>
                </select>
                <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
              </span>
            </label>
            <fieldset v-if="kind === 'goal'" class="form-editor__fieldset" :disabled="saving">
              <label class="form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span>{{ t('Nama target') }}</span>
                <input v-model="name" maxlength="60" :placeholder="t('Contoh: Dana Darurat')" autocomplete="off" required>
              </label>
              <label class="form-editor__amount-panel form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">payments</span>{{ t('Nominal target (Rp)') }}</span>
                <RupiahInput v-model="target" class="form-editor__amount-input" :aria-label="t('Nominal target (Rp)')" :min-amount="1" :placeholder="t('Contoh: 1000000')" required />
              </label>
              <label class="form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">interests</span>{{ t('Ikon target') }}</span>
                <span class="form-editor__select">
                  <select v-model="icon">
                    <option v-for="item in savingsIcons" :key="item" :value="item">{{ ({ savings: t('Tabungan'), shield: t('Dana darurat'), home: t('Rumah'), school: t('Pendidikan'), flight: t('Liburan'), laptop: t('Perangkat'), favorite: t('Kesehatan'), directions_car: t('Kendaraan') })[item] }}</option>
                  </select>
                  <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
                </span>
              </label>
              <label class="form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">event</span>{{ t('Tenggat (opsional)') }}</span>
                <input v-model="deadline" type="date" :min="original?.deadline && original.deadline < today ? original.deadline : today" max="9999-12-31">
              </label>
              <label class="form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">notifications</span>{{ t('Pengingat bulanan') }}</span>
                <span class="form-editor__select">
                  <select v-model.number="reminderDay" aria-describedby="goal-reminder-help">
                    <option :value="0">{{ t('Tidak diaktifkan') }}</option>
                    <option v-for="day in 31" :key="day" :value="day">{{ t('Tanggal') }} {{ day }}</option>
                  </select>
                  <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
                </span>
              </label>
              <p id="goal-reminder-help" class="goal-reminder-help muted">{{ t('Pengingat muncul di aplikasi mulai tanggal pilihan sampai ada setoran bulan tersebut. Tanggal 29–31 mengikuti hari terakhir pada bulan yang lebih pendek.') }}</p>
            </fieldset>
            <template v-else-if="kind === 'reminder-deposit'">
              <fieldset class="form-editor__fieldset reminder-deposit-fields" :disabled="saving">
                <legend class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">payments</span>{{ t('Nominal setoran (Rp)') }}</legend>
                <label v-for="item in reminderDrafts" :key="item.goal.id" class="form-editor__field">
                  <span class="form-editor__field-label">{{ item.goal.name }}</span>
                  <RupiahInput v-model="item.amount" class="form-editor__amount-input" :aria-label="item.goal.name" :min-amount="1" required />
                </label>
              </fieldset>
              <p class="deposit-total" role="status"><span>{{ t('Total setoran') }}</span> <strong>{{ formatRupiah(reminderTotal) }}</strong></p>
              <p v-if="reminderError" class="form-editor__error" role="alert">{{ t(reminderError) }}</p>
            </template>
            <template v-else-if="kind === 'deposit' || kind === 'withdraw'">
              <div class="form-editor__amount-panel">
                <label class="form-editor__field transfer-amount-field">
                  <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">payments</span>{{ t('Nominal transfer (Rp)') }}</span>
                  <RupiahInput v-model="amount" class="form-editor__amount-input" :aria-label="t('Nominal transfer (Rp)')" :disabled="saving" :min-amount="1" required :aria-invalid="!!moneyError" :aria-describedby="moneyError ? 'savings-money-error' : kind === 'withdraw' ? 'savings-available' : depositPreview ? 'savings-deposit-preview' : undefined" />
                </label>
                <p v-if="kind === 'withdraw'" id="savings-available" class="withdrawal-available">{{ t('Dana target tersedia:') }} <strong>{{ formatRupiah(available) }}</strong></p>
                <div v-if="depositPresets.length" class="deposit-presets" role="group" :aria-label="t('Pilihan nominal setoran')">
                  <button
                    v-for="preset in depositPresets" :key="preset" class="secondary" type="button"
                    :aria-pressed="amountNumber === preset" :disabled="saving" @click="amount = String(preset)"
                  >{{ formatRupiah(preset) }}</button>
                </div>
              </div>
              <div class="deposit-preview" :class="{ 'deposit-preview--visible': depositPreview }" aria-live="polite" id="savings-deposit-preview">
                <template v-if="depositPreview">
                  {{ t("Progres setelah setoran") }} <strong>{{ depositPreview.progress }}%</strong>.
                  {{ depositPreview.remaining ? t('Sisa ') + formatRupiah(depositPreview.remaining) + t(' menuju target.') : t('Dana target akan terkumpul.') }}
                </template>
              </div>
              <label class="form-editor__field">
                <span class="form-editor__field-label"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span>{{ t('Keterangan (opsional)') }}</span>
                <input v-model="description" maxlength="120" :disabled="saving">
              </label>
              <p v-if="withdrawalConfirmed" id="savings-withdrawal-confirmation" class="confirmation withdrawal-confirmation" role="status">{{ t('Tarik') }} <strong>{{ formatRupiah(amountNumber) }}</strong> {{ t('dari') }} {{ original?.name }} {{ t('ke') }} {{ t(noteAccounts.find(wallet => wallet.id === account)?.label) }}?</p>
            </template>
            <template v-else>
              <p class="confirmation">{{ kind === 'archive' ? t('Arsipkan target yang sudah tercapai? Dana tetap disisihkan dan riwayat tetap tersimpan.') : kind === 'restore' ? t('Aktifkan kembali target ini agar dapat menambah atau menarik dana?') : t('Hapus target ini? Riwayat setoran dan penarikan tetap disimpan.') }}</p>
              <div v-if="kind === 'delete'" class="delete-target-summary">
                <strong>{{ original?.name }}</strong>
                <p v-if="deleteBlocked" class="error" role="alert">{{ t("Tarik seluruh dana ke dompet terlebih dahulu sebelum menghapus target.") }}</p>
              </div>
              <strong v-else>{{ original?.name }}</strong>
            </template>
            <p v-if="moneyError && (kind === 'deposit' || kind === 'withdraw')" id="savings-money-error" class="form-editor__error" role="alert">{{ t(moneyError) }}</p>
            <p v-if="formError" :class="usesFormEditor ? 'form-editor__error' : 'error'" role="alert">{{ t(formError) }}</p>
            <div v-if="discard" :class="usesFormEditor ? 'form-editor__error' : 'confirmation'">
              <p role="alert">{{ t('Isian belum disimpan. Tutup dan buang isian?') }}</p>
              <div class="actions">
                <button type="button" class="secondary savings-form-continue" @click="discard = false">{{ t('Lanjut mengisi') }}</button>
                <button type="button" class="danger-button" @click="close">{{ t('Buang isian') }}</button>
              </div>
            </div>
          </div>
        </div>
        <footer v-if="!discard" :class="{ 'form-editor__footer': usesFormEditor }">
          <div :class="usesFormEditor ? 'form-editor__footer-actions' : 'savings-editor__footer-actions'">
            <button type="button" class="secondary" :disabled="saving" @click="requestClose">{{ t('Batal') }}</button>
            <button class="primary" :disabled="saving || !ready || !!moneyError || !!deleteBlocked || (kind === 'reminder-deposit' && !canSaveReminders)" type="submit">
              <span v-if="usesFormEditor" class="material-symbols-outlined" aria-hidden="true">check</span>{{ t(submitLabel) }}
            </button>
          </div>
        </footer>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.savings-page { color: var(--ink); }
h2,h3,p { margin: 0; } button,input,select { font: inherit; } button { cursor: pointer; } button:disabled { cursor: not-allowed; opacity: .5; }
button:focus-visible,input:focus-visible,select:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.savings-heading,.goal-title { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.savings-heading { display: block; margin-bottom: 1.6rem; } .savings-heading h2 { font-size: clamp(1.8rem,4vw,2.4rem); margin: .4rem 0; letter-spacing: -.04em; }
.savings-heading__eyebrow-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.savings-heading__eyebrow-row .eyebrow { white-space: nowrap; }
.savings-heading__date { flex: 0 0 auto; }
.savings-heading__main { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "intro action" "note note"; align-items: center; gap: 1rem 1.5rem; }
.savings-heading__intro { grid-area: intro; min-width: 0; }
.savings-heading__main > button { grid-area: action; }
.savings-heading p,.muted { color: var(--muted); line-height: 1.7; font-size: .82rem; }
.savings-transfer-note { grid-area: note; display: flex; align-items: center; gap: .75rem; padding: .8rem 1rem; border: 1px solid color-mix(in srgb, var(--teal) 32%, var(--line)); border-inline-start: 3px solid var(--teal); border-radius: .8rem; background: color-mix(in srgb, var(--teal) 11%, var(--surface)); }
.savings-transfer-note > .material-symbols-outlined { display: grid; flex: 0 0 2.25rem; height: 2.25rem; place-items: center; border-radius: .6rem; color: var(--teal); background: var(--teal-pale); font-size: 1.3rem; }
.savings-heading .savings-transfer-note p { color: var(--ink); font-size: .86rem; line-height: 1.55; }
.savings-heading .eyebrow { color: var(--teal); font-size: .72rem; font-weight: 800; }
.primary,.secondary,.danger-button { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; padding: .7rem 1rem; border-radius: .65rem; font-weight: 800; font-size: .8rem; }
.primary { border: 1px solid var(--teal); background: var(--teal); color: white; }.secondary { border: 1px solid var(--line); background: var(--surface); color: var(--ink); }.danger-button { border: 1px solid var(--line); background: transparent; color: var(--danger); }
.back-to-targets { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; margin: .5rem 0 .75rem; padding: .4rem .75rem; border-radius: .65rem; color: var(--teal); font-size: .8rem; font-weight: 800; }
.back-to-targets > .material-symbols-outlined { font-size: 1rem; }
.back-to-targets, .goal-detail > .actions > .secondary {
  border: 1px solid color-mix(in srgb, var(--teal) 48%, var(--line));
  background: var(--teal-soft);
}
.back-to-targets:hover, .goal-detail > .actions > .secondary:hover:not(:disabled) {
  border-color: var(--teal);
  background: color-mix(in srgb, var(--teal) 18%, var(--surface));
}
.savings-summary { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.savings-summary article,.goal-detail,.target-card { background-color: var(--surface); border: 1px solid var(--line); border-radius: 1rem; padding: 1.3rem; min-width: 0; }
.savings-summary span,.savings-summary small { display: block; color: var(--muted); font-size: .75rem; line-height: 1.6; }
.savings-summary-label { display: flex; align-items: center; gap: .45rem; font-weight: 700; }
.savings-summary-label > span { min-width: 0; overflow-wrap: anywhere; }
.savings-summary-label > .material-symbols-outlined { flex: none; color: var(--teal); font-size: 1.2rem; }
.savings-summary strong { display: block; margin: .6rem 0; font-size: clamp(1.25rem,2.5vw,1.8rem); overflow-wrap: anywhere; }
.target-filters { display: flex; width: fit-content; max-width: 100%; flex-wrap: wrap; gap: .2rem; margin: 1.2rem 0 1rem; padding: .25rem; border: 1px solid var(--line); border-radius: 1.5rem; background: var(--surface); }
.target-filters button { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.2rem; padding: .35rem clamp(.5rem, 2vw, 1rem); border: 0; border-radius: 1.25rem; color: var(--muted); background: transparent; font-size: .85rem; font-weight: 700; }
.target-filters button:not([aria-pressed="true"]):hover { color: var(--teal); background: var(--teal-soft); }
.savings-page .target-filters button[aria-pressed="true"] { color: white; background: linear-gradient(110deg, #6542cb, #7b55d3); }
:global(html.theme-dark) .savings-page .target-filters button[aria-pressed="true"] { color: #180f2c; background: linear-gradient(110deg, #906fff, #a88efb); }
.target-count { min-width: 1.35rem; padding: .04rem .3rem; border-radius: 1rem; color: var(--teal); background: var(--teal-pale); font-size: .72rem; line-height: 1.25; }
[aria-pressed="true"] .target-count { color: inherit; background: rgb(255 255 255 / 24%); }
.target-tab-description { margin: 0 0 1rem; padding: .75rem 1rem; border: 1px solid var(--line); border-radius: .75rem; color: var(--muted); background: var(--teal-soft); font-size: .85rem; line-height: 1.6; }
.target-grid, .savings-empty { box-sizing: border-box; min-height: 18rem; }
.target-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); align-content: start; gap: 1rem; }
.savings-page .target-grid .target-card { display: flex; flex-direction: column; align-items: stretch; min-width: 0; padding: 1.15rem; border-radius: 1.4rem; text-align: left; color: var(--ink); }
.savings-page .target-grid .target-card:hover { border-color: var(--teal); }
.target-name { display: block; margin-top: .85rem; font-size: 1.1rem; line-height: 1.35; overflow-wrap: anywhere; }
.target-totals { display: contents; }
.target-amount { margin-top: .4rem; font-size: 1.55rem; line-height: 1.2; overflow-wrap: anywhere; }
.target-caption, .target-progress, .target-footer { color: var(--muted); font-size: .82rem; line-height: 1.5; }
.target-card progress { height: .5rem; margin: .7rem 0 .45rem; }
.target-progress, .target-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .3rem .55rem; }
.target-progress { padding-bottom: .45rem; }
.target-progress > span, .target-footer > strong { overflow-wrap: anywhere; }
.target-progress strong, .target-footer strong { color: var(--ink); }
.target-footer { min-height: 2.75rem; margin-top: auto; padding-top: .8rem; border-top: 1px dashed var(--line); }
.target-deadline { display: inline-flex; align-items: center; gap: .25rem; }
.target-deadline .material-symbols-outlined { font-size: .95rem; color: var(--teal); }
.goal-icon { display: grid; place-items: center; background: color-mix(in srgb,var(--teal) 10%,var(--surface)); color: var(--teal); width: 2.7rem; height: 2.7rem; flex: none; border-radius: .7rem; }
.badge { padding: .25rem .65rem; border-radius: 1rem; color: var(--teal); background: var(--teal-pale); font-size: .74rem; line-height: 1.3; text-align: center; }
.badge--overdue { color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, var(--surface)); }
.goal-detail .goal-title { justify-content: flex-start; }.goal-detail h3 { overflow-wrap: anywhere; }.goal-detail p { margin-top: .6rem; line-height: 1.6; }.goal-detail .large-amount { display: block; font-size: 2rem; margin-top: 1.4rem; overflow-wrap: anywhere; }
progress { display: block; width: 100%; height: .55rem; border: 0; border-radius: 99px; overflow: hidden; margin: 1rem 0; background: var(--line); accent-color: var(--teal); }progress::-webkit-progress-bar { background: var(--line); }progress::-webkit-progress-value { background: var(--teal); }progress::-moz-progress-bar { background: var(--teal); }
.actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
.goal-detail > .actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr)); grid-auto-rows: 1fr; }
.goal-detail > .actions > button { box-sizing: border-box; width: 100%; min-width: 0; min-height: 2.75rem; padding: .65rem .75rem; line-height: 1.4; text-align: center; }
.goal-detail > .actions > .danger-button {
  border-color: color-mix(in srgb, var(--danger) 50%, var(--line));
  background: color-mix(in srgb, var(--danger) 9%, var(--surface));
}
.goal-detail > .actions > .danger-button:hover {
  border-color: var(--danger);
  background: color-mix(in srgb, var(--danger) 16%, var(--surface));
}
.reminder-deposit-fields { padding: .75rem .9rem .9rem; border: 1px solid color-mix(in srgb, var(--teal) 27%, var(--line)); border-radius: 1rem; background: var(--teal-soft); }
.reminder-deposit-fields legend { padding-inline: .35rem; }
.transfer-context, .deposit-total { display: flex; align-items: center; gap: .65rem; margin: 0; padding: .7rem .85rem; border: 1px solid var(--line); border-radius: .75rem; background: var(--canvas); }
.transfer-context > .material-symbols-outlined { color: var(--teal); font-size: 1.25rem; }
.transfer-context p { margin: .15rem 0 0; color: var(--muted); font-size: .75rem; }
.transfer-context strong { font-size: .875rem; }
.deposit-total { flex-wrap: wrap; justify-content: space-between; font-size: .8125rem; }
.deposit-total strong { font-size: .9375rem; overflow-wrap: anywhere; }
.transfer-amount-field { row-gap: .575rem; }
.withdrawal-available { margin: .2rem 0 0; color: var(--teal-dark); font-size: .75rem; overflow-wrap: anywhere; }
.confirmation.withdrawal-confirmation { margin: 0; background: var(--teal-soft); overflow-wrap: anywhere; }
.deposit-presets { display: flex; flex-wrap: wrap; gap: .4rem; }
.deposit-presets button { min-height: 2.75rem; padding: .45rem .65rem; font-size: .75rem; }
.deposit-presets button[aria-pressed="true"] { border-color: var(--teal); color: var(--teal); background: color-mix(in srgb, var(--teal) 10%, var(--surface)); }
.deposit-preview:empty { display: none; }
.deposit-preview--visible { margin-top: .65rem; padding: .65rem .75rem; border: 1px solid var(--line); border-radius: .6rem; color: var(--ink); background: var(--teal-soft, var(--canvas)); font-size: .82rem; line-height: 1.5; }
.form-editor .deposit-preview--visible { margin-top: 0; }
.goal-reminder-help { margin: 0; padding: .7rem .85rem; border: 1px solid var(--line); border-radius: .75rem; background: var(--teal-soft); }
.savings-page .savings-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .6rem; margin-top: 0; padding: 1rem; border: 1px dashed var(--line); border-radius: 1rem; text-align: center; }
.savings-empty > span { font-size: 3rem; color: var(--teal); }
.savings-empty p { color: var(--muted); }
.success { color: var(--teal); }
.error { color: var(--danger); line-height: 1.6; }
.success { margin-bottom: 1rem; }
.estimate { background: var(--canvas); padding: .8rem; border-radius: .6rem; }
:global(html.theme-dark) .savings-page .target-filters,
:global(html.theme-dark) .savings-page .target-grid .target-card { background: #1a1726; border-color: #38304e; }
:global(html.theme-dark) .savings-page .target-grid .target-card:hover { border-color: var(--teal); }
.savings-editor { overflow: auto; border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); color: var(--ink); padding: 1.5rem; }.savings-editor::backdrop { background: rgb(12 24 22 / 55%); backdrop-filter: blur(4px); }.savings-editor header { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }.savings-editor h2 { font-size: 1.2rem; }.close-button { border: 0; background: transparent; color: var(--muted); font-size: 1.8rem; width: 2.5rem; height: 2.5rem; }.savings-editor label { display: grid; gap: .5rem; margin-top: 1rem; font-size: .8rem; font-weight: 700; }
.savings-editor :is(input, select) { width: 100%; min-height: 2.7rem; box-sizing: border-box; border: 1px solid var(--line); border-radius: .5rem; background: var(--surface); color: var(--ink); padding: .65rem .75rem; }.savings-editor p { margin-top: .75rem; }.savings-editor footer { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: .5rem; margin-top: 1.5rem; }.confirmation { padding: .8rem; background: var(--canvas); border: 1px solid var(--line); border-radius: .6rem; line-height: 1.7; font-size: .85rem; }.transfer-target { font-weight: 800; overflow-wrap: anywhere; }
.savings-editor__footer-actions { display: contents; }
.delete-target-summary { margin-top: .75rem; padding: clamp(.75rem, 2vw, 1rem); border-radius: .6rem; background: var(--canvas); }
.delete-target-summary > strong { display: block; font-size: clamp(.8125rem, 1.2vw, .875rem); line-height: 1.5; overflow-wrap: anywhere; }
.savings-editor .delete-target-summary > .error { margin-top: .5rem; font-size: clamp(.75rem, 1.1vw, .8125rem); line-height: 1.6; overflow-wrap: anywhere; }
html.theme-dark .primary { border-color: var(--teal); }html.theme-dark input { color-scheme: dark; }
@media(max-width:1000px) { .target-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media(max-width:640px) { .savings-heading__eyebrow-row { gap: .35rem; }.savings-heading__eyebrow-row .eyebrow { font-size: .58rem; letter-spacing: 0; }.savings-heading__main { grid-template-columns: minmax(0, 1fr); grid-template-areas: "intro" "note" "action"; }.savings-heading__main > button { width: 100%; }.savings-summary,.target-grid { grid-template-columns: 1fr; }.savings-summary article { padding: 1rem; }.savings-editor { --modal-gutter: 0px; margin: auto 0 0; border-radius: 1rem 1rem 0 0; padding-bottom: max(1.5rem,env(safe-area-inset-bottom)); }.target-filters button { flex: 1; padding-inline: .5rem; } }
@media (max-width: 640px) {
  .savings-heading :is(.savings-heading__intro, .savings-transfer-note) p { font-size: .75rem; }
  .goal-detail h3 { font-size: .875rem; }
  .goal-detail .goal-title p { font-size: .6875rem; }
  .goal-detail .large-amount { font-size: 1.15rem; }
  .goal-detail > p { font-size: .75rem; }
  .savings-empty h3 { font-size: .875rem; }
  .savings-page .target-grid .target-card { border-radius: 1rem; }
  .target-card .goal-title { gap: .8rem; }
  .target-card .goal-icon { width: 2.8rem; height: 2.8rem; border-radius: .8rem; }
  .target-card .badge { padding: .35rem .55rem; font-weight: 800; }
  .target-name { margin: 1rem 0 .75rem; }
  .target-totals { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem; overflow-wrap: anywhere; }
  .target-amount { margin-top: 0; }
  .target-card progress { height: .45rem; margin-top: 1rem; }
  .target-footer { min-height: auto; padding-top: .55rem; }
}
</style>
