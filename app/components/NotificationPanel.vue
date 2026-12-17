<script setup lang="ts">

import BaseModal from './BaseModal.vue'
import CardPagination from './CardPagination.vue'
import type { FinanceNotification } from '~/utils/notifications'
const { t, locale } = useAppLanguage()


const props = defineProps<{ items: FinanceNotification[]; read: string[]; owner: string; loading: boolean; warning: string; storageWarning: string }>()
const emit = defineEmits<{ select: [item: FinanceNotification]; markAll: []; settings: []; refresh: [] }>()
const dialog = ref<InstanceType<typeof BaseModal> | null>(null)
const filters = [
  { id: 'all', label: 'Semua' },
  { id: 'unread', label: 'Belum dibaca' },
  { id: 'read', label: 'Sudah dibaca' },
] as const
type NotificationFilter = typeof filters[number]['id']
const filter = ref<NotificationFilter>('all')
const emptyStates = {
  all: { icon: 'notifications_none', title: 'Belum ada pengingat aktif', description: 'Pengingat tagihan, anggaran, dan targetmu akan muncul di sini saat waktunya tiba.' },
  unread: { icon: 'done_all', title: 'Semua sudah terbaca', description: 'Kamu sudah melihat semua pengingat. Tetap lanjutkan langkah kecilmu.' },
  read: { icon: 'mark_email_read', title: 'Belum ada notifikasi yang dibaca', description: 'Pengingat aktif yang sudah dibaca akan muncul di sini.' },
}
const emptyState = computed(() => emptyStates[filter.value])
const openSequence = ref(0)
const readKeys = computed(() => new Set(props.read))
const itemsByFilter = computed(() => {
  const groups: Record<NotificationFilter, FinanceNotification[]> = { all: props.items, unread: [], read: [] }
  for (const item of props.items) {
    groups[readKeys.value.has(item.readKey) ? 'read' : 'unread'].push(item)
  }
  return groups
})
let previousOverflow: string | undefined
let opener: HTMLElement | null = null
function open() {
  if (!dialog.value || dialog.value.open) return
  opener = document.activeElement as HTMLElement
  filter.value = 'all'
  openSequence.value++
  previousOverflow = document.body.style.overflow
  dialog.value.showModal()
  document.body.style.overflow = 'hidden'
  nextTick(() => dialog.value?.querySelector('.notification-content')?.scrollTo(0, 0))
}
function close() {
  dialog.value?.close()
  if (previousOverflow !== undefined) {
    document.body.style.overflow = previousOverflow
    previousOverflow = undefined
    opener?.focus({ preventScroll: true })
  }
}
function select(item: FinanceNotification) { close(); emit('select', item) }
function settings() { close(); emit('settings') }
function dateLabel(value: string) { return new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short' }).format(new Date(value + 'T12:00:00')) }
watch(() => props.owner, close)
watch(filter, () => dialog.value?.querySelector('.notification-content')?.scrollTo(0, 0))
onBeforeUnmount(close)
defineExpose({ open, close })
</script>

<template>
  <BaseModal ref="dialog" class="notification-panel" aria-labelledby="notification-title" @close="close">
    <header class="notification-header">
      <div class="notification-heading"><span class="notification-emblem material-symbols-outlined" aria-hidden="true">notifications_active</span><div><p class="eyebrow">{{ t("RUANG PENGINGATMU") }}</p><h2 id="notification-title">{{ t("Notifikasi") }}</h2></div><button class="close-button" type="button" :aria-label="t('Tutup notifikasi')" autofocus @click="close"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></div>
      <p class="notification-subtitle">{{ t("Hal kecil hari ini, keuangan lebih tenang esok.") }}</p>
      <div class="notification-toolbar">
        <div class="notification-tabs" role="group" :aria-label="t('Filter notifikasi')">
          <button v-for="option in filters" :key="option.id" type="button" :aria-pressed="filter === option.id" @click="filter = option.id">
            {{ t(option.label) }} <span>{{ itemsByFilter[option.id].length }}</span>
          </button>
        </div>
        <button class="mark-all" type="button" :disabled="!itemsByFilter.unread.length" @click="emit('markAll')"><span class="material-symbols-outlined" aria-hidden="true">done_all</span>{{ t("Tandai semua dibaca") }}</button>
      </div>
    </header>
    <div class="notification-content">
      <p v-if="loading" class="panel-status" role="status">{{ t("Memperbarui pengingat…") }}</p>
      <div v-if="warning" class="panel-warning" role="alert"><span class="material-symbols-outlined" aria-hidden="true">cloud_off</span><div><p>{{ t(warning) }}</p><button type="button" :disabled="loading" @click="emit('refresh')">{{ t("Coba lagi") }}</button></div></div>
      <p v-if="storageWarning" class="panel-status" role="status">{{ t(storageWarning) }}</p>
      <CardPagination :items="itemsByFilter[filter]" :label="t('Notifikasi')" :reset-key="owner + filter + openSequence" v-slot="{ items: entries }">
        <ol v-if="entries.length" class="notification-list">
          <li v-for="item in entries" :key="item.id">
            <button type="button" class="notification-item" :class="[item.tone, { unread: !readKeys.has(item.readKey) }]" @click="select(item)">
              <span class="notification-icon material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span>
              <span class="notification-copy"><span class="notification-meta"><span class="notification-label">{{ t(item.label) }}</span><time :datetime="item.date">{{ dateLabel(item.date) }}</time></span><strong>{{ item.title }}<span v-if="!readKeys.has(item.readKey)" class="unread-dot" role="img" :aria-label="t('Belum dibaca')"></span></strong><span class="notification-description">{{ item.description }}</span><span class="notification-action">{{ t(item.action) }}<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></span></span>
            </button>
          </li>
        </ol>
        <div v-else-if="!loading && !warning" class="notification-empty">
          <span class="empty-orbit"><span class="material-symbols-outlined" aria-hidden="true">{{ emptyState.icon }}</span></span>
          <h3>{{ t(emptyState.title) }}</h3>
          <p>{{ t(emptyState.description) }}</p>
        </div>
      </CardPagination>
    </div>
    <footer class="notification-footer"><span><span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span>{{ t("Pengingat saat aplikasi dibuka") }}</span><button type="button" @click="settings"><span class="material-symbols-outlined" aria-hidden="true">tune</span>{{ t("Pengaturan pengingat") }}</button></footer>
  </BaseModal>
</template>

<style scoped>
.notification-panel { --accent: var(--teal); margin: auto; padding: 0; overflow: hidden; border: 1px solid var(--line); border-radius: 1.5rem; background: var(--surface); color: var(--ink); box-shadow: 0 28px 90px rgb(0 0 0 / 28%); }
.notification-panel[open] { display: flex; flex-direction: column; animation: notification-enter .18s ease-out; }
.notification-panel::backdrop { background: rgb(9 22 19 / 55%); backdrop-filter: blur(5px); }
.notification-panel button { font: inherit; cursor: pointer; color: inherit; }
.notification-panel button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.notification-panel button:disabled { opacity: .45; cursor: default; }
.notification-header { flex: none; padding: 1.5rem 1.5rem 1rem; border-bottom: 1px solid var(--line); background: radial-gradient(ellipse at 95% 0%, color-mix(in srgb, var(--accent) 15%, transparent), transparent 70%); }
.notification-heading { display: flex; gap: .85rem; align-items: center; }
.notification-emblem { display: grid; place-items: center; width: 3rem; height: 3rem; flex: none; border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--line)); border-radius: 1rem; color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); font-size: 1.6rem; transform: rotate(-8deg); }
.eyebrow { margin: 0 0 .3rem; font-size: .6rem; font-weight: 700; letter-spacing: .14em; color: var(--accent); }
h2 { margin: 0; font-size: 1.35rem; }
.close-button { display: grid; place-items: center; min-width: 2.75rem; min-height: 2.75rem; margin-left: auto; border: 1px solid var(--line); border-radius: 50%; background: var(--surface); }
.notification-subtitle { margin: 1rem 0; color: var(--muted); font-size: .8rem; line-height: 1.6; }
.notification-toolbar { display: flex; justify-content: space-between; gap: .6rem; align-items: center; flex-wrap: wrap; }
.notification-tabs { display: flex; flex-wrap: wrap; max-width: 100%; padding: .2rem; gap: .2rem; border: 1px solid var(--line); border-radius: .8rem; }
.notification-tabs button { min-height: 2.5rem; padding: .4rem .65rem; border: 0; border-radius: .6rem; background: transparent; font-size: .75rem; }
.notification-tabs button[aria-pressed=true] { background: color-mix(in srgb, var(--accent) 14%, var(--surface)); color: var(--accent); font-weight: 700; }
.notification-tabs span { margin-inline-start: .25rem; font-size: .7rem; font-variant-numeric: tabular-nums; }
.mark-all { display: flex; align-items: center; gap: .25rem; padding: .3rem 0; min-height: 2.75rem; border: 0; background: transparent; font-size: .7rem !important; color: var(--accent) !important; }
.mark-all .material-symbols-outlined { font-size: 1rem; }
.notification-content { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 1rem; scrollbar-gutter: stable; }
.notification-list { display: grid; gap: .6rem; padding: 0; margin: 0; list-style: none; }
.notification-item { --item-color: var(--accent); display: flex; align-items: flex-start; gap: .8rem; width: 100%; padding: 1rem; text-align: left; border: 1px solid var(--line); border-radius: 1rem; background: var(--surface); transition: border-color .15s, background .15s; }
.notification-item.danger { --item-color: var(--danger, #c54b4b); }
.notification-item.warning { --item-color: var(--warning, #b87821); }
.notification-item.unread { background: color-mix(in srgb, var(--item-color) 5%, var(--surface)); border-color: color-mix(in srgb, var(--item-color) 24%, var(--line)); }
.notification-item:hover { border-color: var(--item-color); background: color-mix(in srgb, var(--item-color) 9%, var(--surface)); }
.notification-icon { display: grid; place-items: center; flex: none; width: 2.6rem; height: 2.6rem; border-radius: .85rem; background: color-mix(in srgb, var(--item-color) 12%, var(--surface)); color: var(--item-color); font-size: 1.3rem; }
.notification-copy { display: grid; gap: .5rem; min-width: 0; flex: 1; }
.notification-meta { display: flex; align-items: center; justify-content: space-between; gap: .4rem; flex-wrap: wrap; font-size: .65rem; }
.notification-label { color: var(--item-color); font-weight: 700; }
time { color: var(--muted); }
.notification-copy strong { font-size: .87rem; line-height: 1.5; overflow-wrap: anywhere; }
.unread-dot { display: inline-block; width: .4rem; height: .4rem; margin: 0 0 .15rem .5rem; border-radius: 50%; background: var(--accent); }
.notification-description { font-size: .76rem; color: var(--muted); line-height: 1.65; overflow-wrap: anywhere; }
.notification-action { display: flex; gap: .25rem; align-items: center; font-size: .72rem; font-weight: 700; color: var(--accent); }
.notification-action .material-symbols-outlined { font-size: .95rem; }
.notification-footer { flex: none; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: .5rem; border-top: 1px solid var(--line); padding: .75rem 1.5rem; }
.notification-footer > span, .notification-footer button { display: flex; align-items: center; gap: .35rem; font-size: .65rem; }
.notification-footer > span { color: var(--muted); }
.notification-footer .material-symbols-outlined { font-size: 1rem; }
.notification-footer button { min-height: 2.75rem; background: transparent; border: 0; padding: 0; color: var(--accent); font-weight: 700; }
.notification-empty { text-align: center; padding: 2rem 1rem; }
.empty-orbit { display: grid; place-items: center; width: 5rem; height: 5rem; margin: 0 auto 1.25rem; border-radius: 50%; border: 1px dashed color-mix(in srgb, var(--accent) 40%, var(--line)); background: color-mix(in srgb, var(--accent) 7%, var(--surface)); color: var(--accent); }
.empty-orbit .material-symbols-outlined { font-size: 2rem; }
.notification-empty h3 { font-size: 1rem; margin: 0 0 .6rem; }
.notification-empty p { max-width: 18rem; margin: auto; color: var(--muted); font-size: .8rem; line-height: 1.7; }
.panel-status { margin: .5rem; color: var(--muted); font-size: .75rem; }
.panel-warning { display: flex; gap: .6rem; padding: .9rem; margin-bottom: .8rem; border: 1px solid var(--line); border-radius: .75rem; font-size: .8rem; }
.panel-warning p { margin: 0 0 .5rem; line-height: 1.5; }
.panel-warning button { border: 0; background: transparent; color: var(--accent); padding: .5rem 0; min-height: 2.75rem; }
@keyframes notification-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 600px) { .notification-panel { --modal-gutter: 0px; margin: auto 0 0; border-bottom: 0; border-radius: 1.5rem 1.5rem 0 0; } .notification-header { padding: 1.2rem 1rem .75rem; } .notification-content { padding: .75rem; } .notification-footer { padding: .5rem 1rem max(.5rem, env(safe-area-inset-bottom)); } .notification-item { padding: .85rem; gap: .65rem; } }
@media (max-width: 640px) {
  .notification-tabs { width: 100%; }
  .notification-tabs button { flex: 1 1 auto; padding-inline: .35rem; }
  .notification-tabs span { margin-inline-start: .125rem; }
}
@media (prefers-reduced-motion: reduce) { .notification-panel[open] { animation: none; } .notification-item { transition: none; } }
</style>
