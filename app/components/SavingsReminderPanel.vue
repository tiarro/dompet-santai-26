<script setup lang="ts">

import { formatRupiah } from '~/utils/currency'
import type { summarizeSavings } from '~/utils/savings'
const { t, locale } = useAppLanguage()


type Reminder = ReturnType<typeof summarizeSavings>['goals'][number]
const props = defineProps<{ goals: Reminder[]; activeGoals: Reminder[]; enabled: boolean }>()
const emit = defineEmits<{ deposit: [goals: Reminder[]] }>()
const excluded = ref<string[]>([])
const selected = computed(() => props.goals.filter(goal => !excluded.value.includes(goal.id)))
const estimate = computed(() => selected.value.reduce((total, goal) => total + (goal.monthly ?? 0), 0))
const unavailable = computed(() => props.activeGoals.filter(goal => !goal.reminderDue))
const helpPageSize = 2
const helpPage = ref(1)
const helpPageCount = computed(() => Math.max(1, Math.ceil(unavailable.value.length / helpPageSize)))
const pagedUnavailable = computed(() => {
  const start = (helpPage.value - 1) * helpPageSize
  return unavailable.value.slice(start, start + helpPageSize)
})
watch([unavailable, () => props.enabled], () => { helpPage.value = 1 })
const dateFormat = computed(() => new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long', year: 'numeric' }))

function onHelpToggle(event: Event) {
  if ((event.target as HTMLDetailsElement).open) helpPage.value = 1
}

function unavailableReason(goal: Reminder) {
  if (goal.depositedThisMonth) return 'Sudah ada setoran bulan ini.'
  if (!goal.reminderDate) return 'Pengingat bulanan belum diaktifkan. Atur di Ubah Target.'
  const date = dateFormat.value.format(new Date(goal.reminderDate + 'T12:00:00'))
  return t('Pengingat mulai tampil pada {date}.', { date })
}

function toggle(id: string) {
  excluded.value = excluded.value.includes(id)
    ? excluded.value.filter(item => item !== id)
    : [...excluded.value, id]
}
</script>

<template>
  <aside class="reminders savings-reminder-panel" aria-labelledby="savings-reminders-title">
    <h3 id="savings-reminders-title">{{ t("Waktunya menabung") }}</h3>
    <p v-if="goals.length" class="reminders-intro">{{ t("Pilih tujuan yang ingin kamu isi bulan ini.") }}</p>
    <p v-else-if="enabled" class="reminders-intro">{{ t("Belum ada pengingat yang perlu ditindaklanjuti hari ini.") }}</p>
    <p v-else class="reminders-intro">{{ t("Pengingat menabung sedang nonaktif.") }} <NuxtLink to="/pengaturan#pengingat">{{ t("Buka pengaturan pengingat") }}</NuxtLink></p>
    <div v-if="goals.length" class="reminder-goals" role="group" :aria-label="t('Tujuan tabungan')">
      <label v-for="goal in goals" :key="goal.id" class="reminder-goal">
        <input type="checkbox" :checked="!excluded.includes(goal.id)" @change="toggle(goal.id)">
        <span class="reminder-icon material-symbols-outlined" aria-hidden="true">{{ goal.icon }}</span>
        <span class="reminder-copy">
          <strong>{{ goal.name }}</strong>
          <small>{{ goal.monthly !== null ? formatRupiah(goal.monthly) + t(' perkiraan per bulan') : t('Sisihkan sesuai kemampuanmu bulan ini.') }}</small>
        </span>
        <span class="reminder-check" aria-hidden="true"></span>
      </label>
    </div>
    <div v-if="goals.length" class="reminder-total" role="status">
      <span>{{ selected.length }} {{ t("tujuan dipilih") }}</span>
      <strong :aria-label="t('Total perkiraan setoran ') + formatRupiah(estimate)">{{ formatRupiah(estimate) }}</strong>
    </div>
    <button v-if="goals.length" class="reminder-action" type="button" :disabled="!selected.length" @click="emit('deposit', selected)">
      {{ t("Tambah tabungan") }}
    </button>
    <details class="reminder-help" :open="enabled && !goals.length" @toggle="onHelpToggle">
      <summary>
        <span class="material-symbols-outlined" aria-hidden="true">info</span>
        <span>{{ t("Kapan target muncul di sini?") }}</span>
      </summary>
      <div class="reminder-help-content">
        <p>{{ t("Target yang belum tercapai tampil mulai tanggal pengingat bulanan hingga ada setoran untuk target itu pada bulan berjalan. Aktifkan pengingat di Pengaturan, lalu pilih tanggalnya di Ubah Target. Tanggal pengingat terpisah dari tenggat target.") }}</p>
        <ul v-if="enabled && unavailable.length">
          <li v-for="goal in pagedUnavailable" :key="goal.id">
            <strong>{{ goal.name }}</strong>
            <span>{{ t(unavailableReason(goal)) }}</span>
          </li>
        </ul>
        <nav v-if="enabled && helpPageCount > 1" class="reminder-help-pagination" :aria-label="t('Halaman penjelasan target tabungan')">
          <button type="button" :disabled="helpPage === 1" :aria-label="t('Halaman sebelumnya')" @click="helpPage--">{{ t('Sebelumnya') }}</button>
          <span role="status" aria-current="page">{{ helpPage }} / {{ helpPageCount }}</span>
          <button type="button" :disabled="helpPage === helpPageCount" :aria-label="t('Halaman berikutnya')" @click="helpPage++">{{ t('Berikutnya') }}</button>
        </nav>
      </div>
    </details>
  </aside>
</template>

<style scoped>
.reminders.savings-reminder-panel {
  --panel: #faf7ff;
  --panel-line: #e2d8f5;
  --option: #fff;
  --selected-option: #f2ebff;
  --option-line: #8058d6;
  --icon-fill: #e7dcfc;
  --subtle: #685884;
  width: 100%;
  box-sizing: border-box;
  margin: 1.25rem 0;
  padding: 1.4rem;
  border: 1px solid var(--panel-line);
  border-radius: 1.5rem;
  background: var(--panel);
  color: var(--ink);
}
:global(html.theme-dark) .reminders {
  --panel: #1a1726;
  --panel-line: #38304e;
  --option: #1d192a;
  --selected-option: #231e33;
  --option-line: #9670ff;
  --icon-fill: #342951;
  --subtle: #bfb1d4;
  color: #fff;
}
h3 { margin: 0; font-size: 1.125rem; font-weight: 800; letter-spacing: -.02em; }
.reminders-intro { margin: .25rem 0 .95rem; color: var(--subtle); font-size: .875rem; line-height: 1.45; }
.reminders-intro a { color: var(--teal); font-weight: 750; }
.reminder-help { --help-padding: 14px; margin-top: .9rem; padding: var(--help-padding); border: 1px solid var(--panel-line); border-radius: .75rem; background: var(--option); font-size: .82rem; line-height: 1.55; }
.reminder-help summary { color: inherit; cursor: pointer; font-weight: 750; }
.reminder-help summary:focus-visible { outline: 2px solid var(--option-line); outline-offset: .2rem; }
.reminder-help summary .material-symbols-outlined { margin-inline: .25rem; color: var(--teal); vertical-align: -.18em; font-size: 1rem; }
.reminder-help-content { display: flex; flex-direction: column; box-sizing: border-box; min-height: 16rem; }
.reminder-help p { margin: .55rem 0 0; color: var(--subtle); }
.reminder-help ul { display: grid; gap: .4rem; list-style: none; padding: var(--help-padding); margin: .65rem 0 0; }
.reminder-help li { display: grid; gap: .1rem; padding: var(--help-padding); border: 1px solid var(--panel-line); border-radius: .5rem; overflow-wrap: anywhere; }
.reminder-help li span { color: var(--subtle); }
.reminder-help-pagination { display: grid; box-sizing: border-box; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: .4rem; width: 100%; max-width: 24rem; margin: auto 0 0 auto; padding: var(--help-padding); }
.reminder-help-pagination button { box-sizing: border-box; min-width: 0; min-height: 2.25rem; padding: var(--help-padding); border: 1px solid var(--panel-line); border-radius: .5rem; background: var(--option); color: inherit; font: inherit; font-size: .78rem; cursor: pointer; }
.reminder-help-pagination button:hover:not(:disabled) { border-color: var(--option-line); background: var(--selected-option); }
.reminder-help-pagination button:focus-visible { outline: 2px solid var(--option-line); outline-offset: 2px; }
.reminder-help-pagination button:disabled { opacity: .5; cursor: default; }
.reminder-help-pagination > span { padding: var(--help-padding); border: 1px solid var(--option-line); border-radius: .5rem; background: linear-gradient(110deg, #6541c7, #794ed4); color: #fff; font-size: .78rem; font-weight: 700; white-space: nowrap; }
:global(html.theme-dark) .reminder-help-pagination > span { background: linear-gradient(110deg, #8966fc, #a48afa); color: #1a122e; }
.reminder-goals { display: grid; gap: .65rem; }
.reminder-goal {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: .85rem;
  min-height: 4.25rem;
  box-sizing: border-box;
  padding: .75rem .875rem;
  border: 1px solid var(--panel-line);
  border-radius: 1rem;
  background: var(--option);
  cursor: pointer;
}
.reminder-goal:has(input:checked) { border-color: var(--option-line); background: var(--selected-option); }
.reminder-goal:hover { border-color: var(--option-line); }
.reminder-goal:has(input:focus-visible), .reminder-action:focus-visible { outline: 2px solid var(--option-line); outline-offset: 3px; }
.reminder-goal input { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); }
.reminder-icon {
  display: grid;
  width: 2.55rem;
  aspect-ratio: 1;
  place-items: center;
  border-radius: .75rem;
  color: var(--teal);
  background: var(--icon-fill);
  font-size: 1.25rem;
}
.reminder-copy strong, .reminder-copy small { display: block; overflow-wrap: anywhere; }
.reminder-copy strong { font-size: .96rem; }
.reminder-copy small { margin-top: .1rem; color: var(--subtle); font-size: .845rem; line-height: 1.3; }
.reminder-check {
  display: grid;
  width: 1.375rem;
  height: 1.375rem;
  box-sizing: border-box;
  place-items: center;
  border: 1px solid var(--option-line);
  border-radius: 50%;
}
.reminder-goal:has(input:checked) .reminder-check { border-color: transparent; background: linear-gradient(120deg, #8057df, #9a77f8); }
.reminder-goal:has(input:checked) .reminder-check::after { content: ''; width: .4rem; height: .67rem; border: solid white; border-width: 0 2px 2px 0; transform: translateY(-1px) rotate(38deg); }
.reminder-total { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .25rem .65rem; margin: 1rem .25rem .7rem; }
.reminder-total span { color: var(--subtle); font-size: .875rem; }
.reminder-total strong { font-size: 1.25rem; }
.reminder-action {
  width: 100%;
  min-height: 3.125rem;
  padding: .65rem 1rem;
  border: 0;
  border-radius: 1rem;
  background: linear-gradient(110deg, #6541c7, #794ed4);
  color: #fff;
  font: inherit;
  font-size: .95rem;
  font-weight: 800;
  cursor: pointer;
}
:global(html.theme-dark) .reminder-action { background: linear-gradient(110deg, #8966fc, #a48afa); color: #1a122e; }
.reminder-action:hover:not(:disabled) { filter: brightness(1.06); }
.reminder-action:disabled { opacity: .5; cursor: not-allowed; }
@media (max-width: 460px) {
  .reminders.savings-reminder-panel { padding: 1rem; }
  .reminder-goal { gap: .6rem; padding-inline: .65rem; }
}
@media (max-width: 640px) {
  .reminder-help-pagination button { min-height: 2.75rem; }
}
</style>
