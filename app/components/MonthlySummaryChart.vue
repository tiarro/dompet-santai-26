<script setup lang="ts">
import type { MoneyNote } from '~/utils/notes'
import { formatRupiah } from '~/utils/currency'

const props = defineProps<{ notes: MoneyNote[]; today: string }>()
const months = computed(() => {
  const current = new Date(props.today + 'T12:00:00')
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(current.getFullYear(), current.getMonth() - 5 + index, 1, 12)
    const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0')].join('-')
    const entries = props.notes.filter(note => note.date.slice(0, 7) === key && note.date <= props.today)
    return {
      key,
      label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date),
      income: entries.filter(note => note.type === 'income').reduce((sum, note) => sum + note.amount, 0),
      expense: entries.filter(note => note.type === 'expense').reduce((sum, note) => sum + note.amount, 0),
    }
  })
})
const maximum = computed(() => Math.max(0, ...months.value.flatMap(month => [month.income, month.expense])))
const periodLabel = computed(() => {
  const format = (key: string) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(key + '-01T12:00:00'))
  return `${format(months.value[0]!.key)} – ${format(months.value.at(-1)!.key)}`
})
function barHeight(amount: number) {
  if (!amount || !maximum.value) return '0%'
  return Math.max(3, amount / maximum.value * 100) + '%'
}
</script>

<template>
  <section class="monthly-chart widget-card" aria-labelledby="monthly-chart-title">
    <div class="chart-heading">
      <div><h2 id="monthly-chart-title">Ringkasan 6 Bulan</h2><p>{{ periodLabel }} · perbandingan pemasukan dan pengeluaran.</p></div>
      <NuxtLink to="/riwayat" class="chart-link">Lihat Riwayat</NuxtLink>
    </div>
    <div class="chart-legend" aria-label="Keterangan grafik">
      <span><i class="income-key" aria-hidden="true" />Pemasukan</span>
      <span><i class="expense-key" aria-hidden="true" />Pengeluaran</span>
    </div>
    <div class="chart-plot" aria-hidden="true">
      <div v-for="month in months" :key="month.key" class="chart-month">
        <div class="chart-bars">
          <span class="chart-bar chart-bar--income" :style="{ height: barHeight(month.income) }" :title="month.label + ': pemasukan ' + formatRupiah(month.income)" />
          <span class="chart-bar chart-bar--expense" :style="{ height: barHeight(month.expense) }" :title="month.label + ': pengeluaran ' + formatRupiah(month.expense)" />
        </div>
        <span class="chart-month-label">{{ month.label }}</span>
      </div>
    </div>
    <div class="sr-only"><table>
      <caption>Data grafik pemasukan dan pengeluaran enam bulan terakhir</caption>
      <thead><tr><th scope="col">Bulan</th><th scope="col">Pemasukan</th><th scope="col">Pengeluaran</th></tr></thead>
      <tbody><tr v-for="month in months" :key="month.key"><th scope="row">{{ month.label }} {{ month.key.slice(0, 4) }}</th><td>{{ formatRupiah(month.income) }}</td><td>{{ formatRupiah(month.expense) }}</td></tr></tbody>
    </table></div>
    <p v-if="!notes.length" class="chart-empty">Grafik akan terisi setelah kamu mencatat pemasukan atau pengeluaran.</p>
  </section>
</template>

<style scoped>
.monthly-chart { margin-top: 1.25rem; color: var(--ink); }
.chart-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.chart-heading h2 { margin: 0; font-size: 1rem; }
.chart-heading p { margin: .35rem 0 0; color: var(--muted); font-size: .78rem; line-height: 1.5; }
.chart-link { flex: none; color: var(--teal); font-size: .78rem; font-weight: 700; }
.chart-legend { display: flex; flex-wrap: wrap; gap: 1rem; margin-top: 1.2rem; color: var(--muted); font-size: .75rem; }
.chart-legend span { display: inline-flex; align-items: center; gap: .4rem; }
.chart-legend i { width: .65rem; height: .65rem; border-radius: .2rem; }
.income-key, .chart-bar--income { background: #168477; }
.expense-key, .chart-bar--expense { background: #d3785c; }
.chart-plot { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .5rem; height: 10rem; margin-top: 1rem; padding: 0 .25rem; border-bottom: 1px solid var(--line); }
.chart-month { display: grid; grid-template-rows: minmax(0, 1fr) auto; min-width: 0; text-align: center; }
.chart-bars { display: flex; align-items: flex-end; justify-content: center; gap: .25rem; min-height: 0; border-bottom: 1px dashed var(--line); }
.chart-bar { width: min(28%, 1.3rem); min-height: 0; border-radius: .3rem .3rem 0 0; transition: height .2s ease; }
.chart-month-label { padding: .5rem .1rem; color: var(--muted); font-size: .7rem; text-transform: capitalize; }
.chart-empty { margin: .5rem 0 0; color: var(--muted); font-size: .78rem; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (max-width: 480px) { .monthly-chart { padding: 1rem; }.chart-plot { height: 8rem; gap: .2rem; }.chart-bars { gap: .15rem; } }
@media (prefers-reduced-motion: reduce) { .chart-bar { transition: none; } }
html.theme-dark .income-key, html.theme-dark .chart-bar--income { background: #57c8b7; }
html.theme-dark .expense-key, html.theme-dark .chart-bar--expense { background: #f0a080; }
</style>
