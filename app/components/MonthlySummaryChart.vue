<script setup lang="ts">

import type { MoneyNote } from '~/utils/notes'
import { formatRupiah } from '~/utils/currency'
const { t, locale } = useAppLanguage()


const props = defineProps<{ notes: MoneyNote[]; today: string }>()
const months = computed(() => {
  const current = new Date(props.today + 'T12:00:00')
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(current.getFullYear(), current.getMonth() - 5 + index, 1, 12)
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0')].join('-')
    const entries = props.notes.filter(note => note.date.slice(0, 7) === key && note.date <= props.today)
    return {
      key,
      label: new Intl.DateTimeFormat(locale.value, { month: 'short' }).format(date),
      income: entries.filter(note => note.type === 'income').reduce((sum, note) => sum + note.amount, 0),
      expense: entries.filter(note => note.type === 'expense').reduce((sum, note) => sum + note.amount, 0),
    }
  })
})
const periodLabel = computed(() => {
  const format = (key: string) => new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(new Date(key + '-01T12:00:00'))
  return `${format(months.value[0]!.key)} – ${format(months.value.at(-1)!.key)}`
})
const totals = computed(() => months.value.reduce((sum, month) => ({
  income: sum.income + month.income,
  expense: sum.expense + month.expense,
}), { income: 0, expense: 0 }))
const totalFlow = computed(() => totals.value.income + totals.value.expense)
const incomeShare = computed(() => totalFlow.value ? totals.value.income / totalFlow.value * 100 : 50)
const pieDescription = computed(() => t('Pemasukan {income}, {incomePercent} persen; pengeluaran {expense}, {expensePercent} persen dari total nominal transaksi enam bulan.', { income: formatRupiah(totals.value.income), incomePercent: Math.round(incomeShare.value), expense: formatRupiah(totals.value.expense), expensePercent: Math.round(100 - incomeShare.value) }))
</script>

<template>
  <section class="monthly-chart widget-card" aria-labelledby="monthly-chart-title">
    <div class="chart-heading">
      <div><h2 id="monthly-chart-title">{{ t("Arus Uang 6 Bulan") }}</h2><p>{{ periodLabel }} {{ t("· proporsi total pemasukan dan pengeluaran.") }}</p></div>
      <NuxtLink to="/riwayat" class="chart-link dashboard-view-link"><span class="material-symbols-outlined" aria-hidden="true">visibility</span><span>{{ t("Lihat Riwayat") }}</span></NuxtLink>
    </div>
    <div class="pie-chart-layout">
      <div
        class="pie-chart"
        :class="{ 'pie-chart--empty': !totalFlow }"
        :style="{ '--income-share': `${incomeShare}%` }"
        role="img"
        :aria-label="pieDescription"
      >
        <div class="pie-chart__depth"></div>
        <div class="pie-chart__face"></div>
      </div>
      <div class="pie-chart-details">
        <div class="chart-legend" :aria-label="t('Rincian proporsi enam bulan')">
          <div class="chart-legend__item">
            <span class="chart-legend__swatch income-key" aria-hidden="true"></span>
            <span class="chart-legend__copy"><strong>{{ t("Pemasukan") }}</strong><span>{{ formatRupiah(totals.income) }} · {{ Math.round(incomeShare) }}%</span></span>
          </div>
          <div class="chart-legend__item">
            <span class="chart-legend__swatch expense-key" aria-hidden="true"></span>
            <span class="chart-legend__copy"><strong>{{ t("Pengeluaran") }}</strong><span>{{ formatRupiah(totals.expense) }} · {{ Math.round(100 - incomeShare) }}%</span></span>
          </div>
        </div>
        <p class="chart-note">{{ t("Persentase dihitung dari total nominal pemasukan dan pengeluaran, bukan saldo bersih.") }}</p>
      </div>
    </div>
    <div class="sr-only"><table>
      <caption>{{ t("Data bulanan yang diringkas pada diagram pie: pemasukan dan pengeluaran enam bulan terakhir") }}</caption>
      <thead><tr><th scope="col">{{ t("Bulan") }}</th><th scope="col">{{ t("Pemasukan") }}</th><th scope="col">{{ t("Pengeluaran") }}</th></tr></thead>
      <tbody><tr v-for="month in months" :key="month.key"><th scope="row">{{ month.label }} {{ month.key.slice(0, 4) }}</th><td>{{ formatRupiah(month.income) }}</td><td>{{ formatRupiah(month.expense) }}</td></tr></tbody>
    </table></div>
    <p v-if="!totalFlow" class="chart-empty">{{ t("Diagram akan terisi setelah ada pemasukan atau pengeluaran dalam periode ini.") }}</p>
  </section>
</template>

<style scoped>
.monthly-chart { margin-top: 1.25rem; color: var(--ink); }
.chart-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.chart-heading h2 { margin: 0; font-size: 1rem; }
.chart-heading p { margin: .35rem 0 0; color: var(--muted); font-size: .78rem; line-height: 1.5; }
.chart-link { flex: none; color: var(--teal); font-size: .78rem; font-weight: 700; }
.pie-chart-layout { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); align-items: center; gap: clamp(.75rem, 2vw, 1.75rem); max-width: 42rem; min-height: 15rem; margin: 1.25rem auto .25rem; padding: .5rem 1rem 1rem; }
.pie-chart { --income-share: 50%; --income-color: #8170db; --expense-color: #ef8a72; --income-depth: #5743ac; --expense-depth: #bf5f4d; position: relative; isolation: isolate; width: min(100%, 14rem); aspect-ratio: 1; margin: 0 auto .65rem; }
.pie-chart__depth, .pie-chart__face { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from -90deg, var(--income-depth) 0 var(--income-share), var(--expense-depth) var(--income-share) 100%); }
.pie-chart__depth { z-index: -1; transform: translateY(.85rem); filter: brightness(.84); box-shadow: 0 .9rem 1.25rem rgb(43 31 68 / 23%); }
.pie-chart__face { border: 1px solid rgb(255 255 255 / 68%); background: conic-gradient(from -90deg, #b5a6ff 0%, var(--income-color) var(--income-share), #ffad91 var(--income-share), var(--expense-color) 100%); box-shadow: inset 0 .4rem .7rem rgb(255 255 255 / 34%), inset 0 -.35rem .65rem rgb(54 37 88 / 15%), 0 .25rem .65rem rgb(55 38 83 / 12%); }
.pie-chart--empty { --income-share: 100%; --income-color: #b9b4c6; --income-depth: #888294; }
.pie-chart--empty .pie-chart__face { background: linear-gradient(145deg, #ddd9e7, #aaa5b8); }
.pie-chart--empty .pie-chart__depth { background: #858091; }
.pie-chart-details { min-width: 0; }
.chart-legend { display: grid; gap: .95rem; color: var(--muted); font-size: .75rem; }
.chart-legend__item { display: flex; align-items: center; gap: .75rem; min-width: 0; }
.chart-legend__swatch { width: 1rem; height: 1rem; flex: 0 0 1rem; border-radius: .35rem; box-shadow: inset 2px 2px 3px rgb(255 255 255 / 42%), 0 2px 4px rgb(37 27 58 / 18%); }
.income-key { background: linear-gradient(145deg, #b5a6ff, #7563cf); }
.expense-key { background: linear-gradient(145deg, #ffad91, #df745e); }
.chart-legend__copy { display: grid; gap: .25rem; min-width: 0; }
.chart-legend__copy strong { color: var(--ink); font-size: .82rem; }
.chart-legend__copy > span { color: var(--muted); font-size: .76rem; overflow-wrap: anywhere; }
.chart-note { margin: 1rem 0 0; color: var(--muted); font-size: .68rem; line-height: 1.55; }
.chart-empty { margin: .5rem 0 0; color: var(--muted); font-size: .78rem; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (max-width: 40rem) { .pie-chart-layout { grid-template-columns: 1fr; gap: .75rem; padding-inline: .25rem; }.pie-chart { width: min(68vw, 12rem); }.chart-legend { grid-template-columns: repeat(2, minmax(0,1fr)); gap: .65rem; }.chart-legend__item { align-items: flex-start; gap: .45rem; }.chart-legend__copy > span { font-size: .68rem; } }
html.theme-dark .pie-chart { --income-color: #aa95ed; --expense-color: #ef927d; --income-depth: #6551a8; --expense-depth: #aa5748; }
html.theme-dark .pie-chart__face { background: conic-gradient(from -90deg, #c4b4ff 0%, var(--income-color) var(--income-share), #ffc0a5 var(--income-share), var(--expense-color) 100%); }
html.theme-dark .pie-chart--empty { --income-color: #827d91; --income-depth: #625d6f; }
@media (prefers-reduced-motion: reduce) { .pie-chart__face, .pie-chart__depth { transition: none; } }
</style>
