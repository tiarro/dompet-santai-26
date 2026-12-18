<script setup lang="ts">
import type { SavingsGoal, SavingsMovement } from '~/utils/savings'
import { historyDateLabel, historyPageSize, historyYesterday } from '~/utils/history'
import { noteAccounts } from '~/utils/notes'
import { formatRupiah } from '~/utils/currency'
import BaseModal from './BaseModal.vue'
import HistoryReloadButton from './HistoryReloadButton.vue'
import NumberedPagination from './NumberedPagination.vue'

const props = defineProps<{ goals: SavingsGoal[]; movements: SavingsMovement[]; today: string; ready: boolean }>()
const emit = defineEmits<{ createTarget: [] }>()
const goalId = defineModel<string>({ required: true })
const { t, locale } = useAppLanguage()
const { loading } = useCloudFinance()
const listLoading = computed(() => !props.ready || loading.value)
const yesterday = computed(() => historyYesterday(props.today))
const goalNames = computed(() => new Map(props.goals.map(goal => [goal.id, goal.name])))
const walletNames = new Map(noteAccounts.map(wallet => [wallet.id, wallet.label]))

function goalLabel(goal: SavingsGoal) {
  return goal.name + (goal.deleted ? t(' (dihapus)') : '')
}

const selectedGoalLabel = computed(() => {
  const goal = props.goals.find(item => item.id === goalId.value)
  return goal ? goalLabel(goal) : t('Semua target')
})

const rows = computed(() => {
  const balances = new Map<string, number>()
  return [...props.movements]
    .sort((a, b) => a.date.localeCompare(b.date) || Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map(movement => {
      const deposit = movement.direction === 'deposit'
      const balance = (balances.get(movement.goalId) ?? 0) + (deposit ? movement.amount : -movement.amount)
      balances.set(movement.goalId, balance)
      return { movement, deposit, balance }
    })
    .reverse()
})
const filtered = computed(() => goalId.value ? rows.value.filter(({ movement }) => movement.goalId === goalId.value) : rows.value)
const page = ref(1)
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / historyPageSize)))
const currentPage = computed(() => Math.min(page.value, pageCount.value))
const pageRows = computed(() => {
  const start = (currentPage.value - 1) * historyPageSize
  return filtered.value.slice(start, start + historyPageSize)
})
const viewport = ref<HTMLElement | null>(null)
const goalFilter = ref<HTMLSelectElement | null>(null)
const activeRow = ref('')
const detail = ref<(typeof rows.value)[number]>()
const dialog = ref<InstanceType<typeof BaseModal> | null>(null)
let returnFocus: HTMLElement | null = null
let previousOverflow = ''

watch(goalId, () => { page.value = 1 })
watch(pageCount, count => { page.value = Math.min(page.value, count) })
watch([currentPage, goalId], () => {
  activeRow.value = ''
  if (viewport.value) viewport.value.scrollTop = 0
})
const tabbableId = computed(() => pageRows.value.find(({ movement }) => movement.id === activeRow.value)?.movement.id ?? pageRows.value[0]?.movement.id)

function showAllTransfers() {
  goalId.value = ''
  goalFilter.value?.focus({ preventScroll: true })
}

function dateLabel(date: string) {
  if (date === props.today) return t('Hari ini')
  if (date === yesterday.value) return t('Kemarin')
  return historyDateLabel(date, locale.value)
}

function navigateRows(event: KeyboardEvent) {
  if (!viewport.value || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const buttons = Array.from(viewport.value.querySelectorAll<HTMLButtonElement>('button.history-row'))
  const index = buttons.findIndex(button => button === event.target)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
    : Math.max(0, Math.min(buttons.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))
  event.preventDefault()
  buttons[next]?.focus()
}

async function openDetail(row: (typeof rows.value)[number], event: MouseEvent) {
  returnFocus = event.currentTarget as HTMLElement
  detail.value = row
  await nextTick()
  if (!dialog.value || dialog.value.open) return
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  dialog.value.showModal()
}

function closeDetail() {
  dialog.value?.close()
  document.body.style.overflow = previousOverflow
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
  detail.value = undefined
}

onBeforeUnmount(() => {
  if (dialog.value?.open) closeDetail()
})
</script>

<template>
  <section class="history-transactions savings-history" aria-labelledby="savings-history-title">
    <header class="list-heading">
      <h3 id="savings-history-title"><span class="material-symbols-outlined" aria-hidden="true">list_alt</span>{{ t('Riwayat Tabungan') }}</h3>
      <div class="history-controls">
        <div class="history-goal-filter">
          <select ref="goalFilter" v-model="goalId" :aria-label="t('Riwayat target')" :disabled="!ready">
            <option value="">{{ t('Semua target') }}</option>
            <option v-for="goal in goals" :key="goal.id" :value="goal.id">{{ goalLabel(goal) }}</option>
          </select>
          <span class="history-goal-filter-label" aria-hidden="true">
            <span>{{ selectedGoalLabel }}</span>
            <span class="material-symbols-outlined">expand_more</span>
          </span>
        </div>
        <HistoryReloadButton icon-only-on-mobile />
      </div>
    </header>
    <div class="history-list-body" :class="{ 'history-list-body--loading': listLoading }">
      <div
        v-if="ready && filtered.length"
        :inert="listLoading"
        ref="viewport"
        class="history-viewport"
        :class="{ 'history-viewport--paged': pageCount > 1 }"
        role="region"
        aria-labelledby="savings-history-title"
        @keydown="navigateRows"
      >
        <p id="savings-history-keyboard-hint" class="sr-only">{{ t('Gunakan tombol panah atas dan bawah untuk berpindah catatan. Home dan End menuju catatan pertama dan terakhir di halaman ini.') }}</p>
        <ul class="history-list">
          <li v-for="(row, index) in pageRows" :key="row.movement.id">
            <h4 v-if="row.movement.date !== pageRows[index - 1]?.movement.date" class="history-day">
              <span class="material-symbols-outlined" aria-hidden="true">calendar_today</span>
              {{ dateLabel(row.movement.date) }}
            </h4>
            <button
              class="history-row" type="button" :tabindex="row.movement.id === tabbableId ? 0 : -1"
              aria-describedby="savings-history-keyboard-hint"
              @focus="activeRow = row.movement.id" @click="openDetail(row, $event)"
            >
              <span class="transaction-icon material-symbols-outlined" aria-hidden="true">{{ row.deposit ? 'south_west' : 'north_east' }}</span>
              <span class="transaction-copy">
                <strong>{{ goalNames.get(row.movement.goalId) }}</strong>
                <span>{{ t(row.deposit ? 'Setoran' : 'Penarikan') }} &middot; {{ t(row.deposit ? 'Dari' : 'Ke') }} {{ t(walletNames.get(row.movement.account)) }}</span>
                <span v-if="row.movement.description">{{ row.movement.description }}</span>
              </span>
              <span class="transaction-values">
                <span class="transaction-amount" :class="{ deposit: row.deposit }">{{ row.deposit ? '+' : '−' }}{{ formatRupiah(row.movement.amount) }}</span>
                <span class="transaction-balance">{{ t('Saldo target') }} {{ formatRupiah(row.balance) }}</span>
              </span>
              <span class="transaction-actions" aria-hidden="true"><span class="row-arrow material-symbols-outlined">chevron_right</span></span>
            </button>
          </li>
        </ul>
      </div>
      <div v-else-if="!listLoading" class="history-empty">
        <span class="material-symbols-outlined" aria-hidden="true">{{ rows.length ? 'search_off' : 'history' }}</span>
        <h3>{{ t(rows.length ? 'Tidak ada transfer untuk target ini' : 'Belum ada riwayat') }}</h3>
        <p>{{ t(rows.length ? 'Pilih target lain untuk melihat setoran dan penarikannya.' : 'Belum ada setoran atau penarikan.') }}</p>
        <button v-if="rows.length" type="button" class="primary history-empty-action" @click="showAllTransfers">
          <span class="material-symbols-outlined" aria-hidden="true">list_alt</span>
          {{ t('Lihat semua transfer') }}
        </button>
        <button v-else-if="!goals.some(goal => !goal.deleted)" type="button" class="primary history-empty-action" @click="emit('createTarget')">
          <span class="material-symbols-outlined" aria-hidden="true">add</span>
          {{ t('Buat target pertama') }}
        </button>
      </div>
      <div v-if="listLoading" class="history-list-loading" role="status">
        <span class="history-spinner" aria-hidden="true" />
        {{ t('Memuat riwayat tabungan...') }}
      </div>
    </div>
    <NumberedPagination
      v-if="ready && filtered.length"
      class="history-pagination"
      :inert="listLoading"
      show-numbers-on-mobile
      :page="currentPage"
      :page-count="pageCount"
      :page-size="historyPageSize"
      :total="filtered.length"
      item-label=""
      navigation-label="Halaman riwayat tabungan"
      @change="page = $event"
    />
    <BaseModal ref="dialog" class="history-detail" aria-labelledby="savings-transfer-title">
      <template v-if="detail">
        <header class="detail-header">
          <h2 id="savings-transfer-title">{{ t('Detail Transfer Tabungan') }}</h2>
          <button class="icon-button" type="button" :aria-label="t('Tutup detail transfer')" autofocus @click="closeDetail"><span aria-hidden="true">×</span></button>
        </header>
        <div class="detail-content">
          <div class="detail-summary">
            <span class="detail-icon material-symbols-outlined" aria-hidden="true">{{ detail.deposit ? 'south_west' : 'north_east' }}</span>
            <div class="detail-summary-copy">
              <p class="detail-kind">{{ t(detail.deposit ? 'Setoran' : 'Penarikan') }}</p>
              <p class="detail-amount">{{ detail.deposit ? '+' : '−' }}{{ formatRupiah(detail.movement.amount) }}</p>
            </div>
          </div>
          <dl class="detail-facts">
            <div><dt>{{ t('Nama target') }}</dt><dd>{{ goalNames.get(detail.movement.goalId) }}</dd></div>
            <div><dt>{{ t(detail.deposit ? 'Sumber dana' : 'Dompet tujuan') }}</dt><dd>{{ t(walletNames.get(detail.movement.account)) }}</dd></div>
            <div><dt>{{ t('Tanggal') }}</dt><dd>{{ historyDateLabel(detail.movement.date, locale) }}</dd></div>
            <div class="detail-balance"><dt>{{ t('Saldo target') }}</dt><dd>{{ formatRupiah(detail.balance) }}</dd></div>
            <div class="detail-description"><dt>{{ t('Keterangan') }}</dt><dd>{{ detail.movement.description || t('Tanpa keterangan') }}</dd></div>
          </dl>
        </div>
      </template>
    </BaseModal>
  </section>
</template>

<style scoped>
.savings-history { display: flex; flex-direction: column; min-height: 18rem; }
.list-heading { flex-wrap: wrap; }
.history-controls { display: flex; align-items: center; justify-content: end; gap: .5rem; min-width: 0; max-width: 100%; margin-inline-start: auto; }
.history-goal-filter { display: flex; min-width: 0; }
.history-goal-filter-label { display: none; }
.history-controls select {
  min-width: 0;
  max-width: 13rem;
  min-height: 2.75rem;
  padding: .45rem .75rem;
  border: 1px solid var(--line);
  border-radius: .75rem;
  background: var(--history-list-tint);
  color: var(--ink);
  font: inherit;
  font-size: .78rem;
}
.savings-history .history-row { min-height: 6.5rem; }
.history-empty { display: grid; flex: 1; place-content: center; justify-items: center; gap: .55rem; }
.savings-history .history-empty h3 { margin: .25rem 0 0; font-size: .875rem; }
.savings-history .history-empty p { max-width: 32ch; margin: 0; font-size: .75rem; }
.history-empty-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .4rem;
  min-height: 2.75rem;
  margin-top: .25rem;
  padding: .5rem .875rem;
  border-radius: .75rem;
  font-size: .75rem;
  font-weight: 800;
  cursor: pointer;
}
.history-empty-action .material-symbols-outlined { font-size: 1rem; }
.deposit { color: var(--teal); }
.savings-history > .history-pagination { margin-top: auto; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
:global(html.theme-dark) .history-controls select { color-scheme: dark; }
@media (max-width: 640px) {
  .list-heading { flex-wrap: nowrap; gap: .5rem; }
  .list-heading h3 { flex: none; max-width: 48%; overflow-wrap: anywhere; }
  .history-controls { flex: 1; gap: .375rem; }
  .history-goal-filter { position: relative; flex: 1 1 13rem; max-width: 13rem; min-height: 2.75rem; }
  .history-goal-filter select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .history-goal-filter-label {
    display: flex;
    width: 100%;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: .125rem;
    padding: .45rem .5rem;
    border: 1px solid var(--line);
    border-radius: .75rem;
    background: var(--history-list-tint);
    font-size: .78rem;
    pointer-events: none;
  }
  .history-goal-filter-label > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .history-goal-filter-label > .material-symbols-outlined { flex: none; color: var(--teal); font-size: 1rem; }
  .history-goal-filter:has(select:focus-visible) .history-goal-filter-label { outline: 2px solid var(--teal); outline-offset: 2px; }
}
@media (max-width: 420px) {
  .list-heading h3 > .material-symbols-outlined { display: none; }
}
</style>
