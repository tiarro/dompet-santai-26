<script setup lang="ts">
import DashboardEmptyState from './DashboardEmptyState.vue'
import AssistantDialog from './AssistantDialog.vue'

import ProfileDialog from '~/components/ProfileDialog.vue';
import ProfileAvatar from '~/components/ProfileAvatar.vue';
import SavingsOverview from '~/components/SavingsOverview.vue';
import SettingsOverview from '~/components/SettingsOverview.vue';
import { notesReminderDue } from '~/utils/settings';
import ReceiptViewer from '~/components/ReceiptViewer.vue';
import HistoryOverview from '~/components/HistoryOverview.vue';
import AddNoteDialog from '~/components/AddNoteDialog.vue';
import CardPagination from '~/components/CardPagination.vue';
import NumberedPagination from '~/components/NumberedPagination.vue';
import BillsCard from '~/components/BillsCard.vue';
import NotificationPanel from '~/components/NotificationPanel.vue';
import PendingNotesCard from '~/components/PendingNotesCard.vue';
import MonthlySummaryChart from '~/components/MonthlySummaryChart.vue';
import type { SavedNote } from '~/utils/pendingNotes';
import { buildNotifications, type FinanceNotification } from '~/utils/notifications';
import { localDate, noteAccounts, reservedSavings, summarizeNotes, type MoneyNote } from '~/utils/notes';
import { formatRupiah } from '~/utils/currency';
import { summarizeBudgets } from '~/utils/budgets';
import { summarizeSavings } from '~/utils/savings';
const { t, locale, language, categoryLabel } = useAppLanguage()

const props = defineProps<{ section?: 'home' | 'budgets' | 'history' | 'savings' | 'settings' }>();
const historyPage = computed(() => props.section === 'history');
const historyOverview = ref<InstanceType<typeof HistoryOverview> | null>(null);
const savingsPage = computed(() => props.section === 'savings');
const settingsPage = computed(() => props.section === 'settings');
const settingsDirty = ref(false);
const budgetPage = computed(() => props.section === 'budgets');
const { catalog, ready: categoriesReady, storageError: categoriesError, save: saveCategory, readLatest: readLatestCategories } = useCategories();
const { budgets: monthlyBudgets, ready: budgetsReady, storageError: budgetError, save: saveBudget } = useBudgets(readLatestCategories);
function openBudgetExpense(category: string, month: string) {
  if (month > today.value.slice(0, 7)) return;
  noteDialog.value?.open({ category, date: month === today.value.slice(0, 7) ? today.value : month + '-01' });
}
function navigateMenu(label: string) {
  if (label === 'Asisten') assistantDialog.value?.open();
  if (label === 'Beranda') navigateTo('/');
  if (label === 'Anggaran') navigateTo('/anggaran');
  if (label === 'Riwayat') navigateTo('/riwayat');
  if (label === 'Tabungan') navigateTo('/tabungan');
  if (label === 'Pengaturan') navigateTo('/pengaturan');
}
function menuActive(label: string) { return label === (settingsPage.value ? 'Pengaturan' : savingsPage.value ? 'Tabungan' : historyPage.value ? 'Riwayat' : budgetPage.value ? 'Anggaran' : 'Beranda'); }

const defaultProfileImage = '/avatar-default.svg';

const { notes, transfers, balances, openings, settings, ready, storageError, today, save, update, remove, readOnlyOffline } = useMoneyNotes(readLatestCategories);
const { data: savingsData, ready: savingsReady, error: savingsError } = useSavings(readLatestCategories);
const savingsSummary = computed(() => summarizeSavings(savingsData.value, today.value));
const homeSavings = computed(() => [...savingsSummary.value.goals].sort((a, b) => Number(a.archived) - Number(b.archived) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)));
const receiptViewer = ref<InstanceType<typeof ReceiptViewer> | null>(null);
const noteDialog = ref<InstanceType<typeof AddNoteDialog> | null>(null);
const reminderRoute = useRoute();
watch(() => [ready.value, noteDialog.value, reminderRoute.query.pengingat] as const, async ([loaded, dialog, reminder]) => {
  if (!import.meta.client || !loaded || !dialog || reminder !== 'catatan') return;
  dialog.open();
  const query = { ...reminderRoute.query }; delete query.pengingat;
  await navigateTo({ path: reminderRoute.path, query }, { replace: true });
}, { flush: 'post' });
const user = useSupabaseUser();
const assistantDialog = ref<InstanceType<typeof AssistantDialog> | null>(null);
const profileName = computed(() => {
  const name = user.value?.user_metadata?.username;
  return (typeof name === 'string' ? name.trim() : '') || user.value?.email || '';
});
const currentDateLabel = computed(() => new Intl.DateTimeFormat(locale.value, {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
}).format(new Date(`${today.value}T12:00:00`)));
const notificationOwner = computed(() => user.value?.sub ?? '');
const billStore = useBills();
const notificationPanel = ref<InstanceType<typeof NotificationPanel> | null>(null);
const { read: readNotifications, mark: markNotifications, storageWarning: notificationStorageWarning, loading: notificationReadLoading, error: notificationReadError, refresh: refreshNotificationRead } = useNotificationRead(notificationOwner);
const { image: profileImage, savePhoto } = useProfilePhoto(defaultProfileImage);
const profileDialog = ref<InstanceType<typeof ProfileDialog> | null>(null);
const totalBalance = computed(() => Object.values(balances.value).reduce((sum, value) => sum + value, 0) + reservedSavings(transfers.value, today.value));
const navScrolled = ref(false);
function syncNavScroll() { navScrolled.value = window.scrollY > 0; }
onMounted(() => {
  syncNavScroll();
  window.addEventListener('scroll', syncNavScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('scroll', syncNavScroll));
const reminderClock = ref(new Date());
const timeGreeting = computed(() => {
  const hour = reminderClock.value.getHours();
  if (hour >= 5 && hour < 11) return { message: 'Selamat pagi', icon: 'light_mode' };
  if (hour >= 11 && hour < 15) return { message: 'Selamat siang', icon: 'sunny' };
  if (hour >= 15 && hour < 19) return { message: 'Selamat sore', icon: 'wb_twilight' };
  return { message: 'Selamat malam', icon: 'dark_mode' };
});
const greetingText = computed(() => t(timeGreeting.value.message));
const greetingName = computed(() => profileName.value ? ` ${profileName.value}` : '');
const greetingStatus = computed(() => t(', kamu masih aman hari ini.'));
let reminderTimer: ReturnType<typeof setInterval> | undefined;
function syncReminderClock() { reminderClock.value = new Date(); today.value = localDate(reminderClock.value); }
onMounted(() => { syncReminderClock(); reminderTimer = setInterval(syncReminderClock, 30000); window.addEventListener('focus', syncReminderClock); });
onBeforeUnmount(() => { clearInterval(reminderTimer); window.removeEventListener('focus', syncReminderClock); });
const showNoteReminder = computed(() => ready.value && notesReminderDue(settings.value, notes.value, reminderClock.value));
const notifications = computed(() => buildNotifications({
  language: language.value,
  now: reminderClock.value, bills: billStore.items.value, budgets: monthlyBudgets.value, notes: notes.value,
  savings: savingsData.value, settings: settings.value, catalog: catalog.value,
  financeReady: ready.value && !storageError.value, billsReady: !billStore.error.value,
  budgetsReady: budgetsReady.value && categoriesReady.value && !budgetError.value && !categoriesError.value,
  savingsReady: savingsReady.value && !savingsError.value,
}));
const unreadNotifications = computed(() => notifications.value.filter(item => !readNotifications.value.includes(item.readKey)).length);
const notificationLoading = computed(() => notificationReadLoading.value || billStore.loading.value || (!ready.value && !storageError.value));
const notificationWarning = computed(() => [
  notificationReadError.value,
  billStore.error.value ? 'Pengingat tagihan belum bisa dimuat.' : '',
  storageError.value || budgetError.value || savingsError.value || categoriesError.value ? 'Sebagian pengingat keuangan belum bisa dimuat.' : '',
].filter(Boolean).join(' '));
const { refresh: refreshFinance } = useSettings();
function refreshNotifications() { void billStore.refresh(); void refreshFinance(); void refreshNotificationRead(); }
function openNotifications() { syncReminderClock(); notificationPanel.value?.open(); void billStore.refresh(); void refreshNotificationRead(); }
async function selectNotification(item: FinanceNotification) {
  markNotifications([item]);
  if (item.kind === 'note') { noteDialog.value?.open(); return; }
  if (item.kind === 'bill') await navigateTo({ path: '/', query: { bill: item.target } });
  if (item.kind === 'budget') await navigateTo({ path: '/anggaran', query: { category: item.target } });
  if (item.kind === 'savings') await navigateTo({ path: '/tabungan', query: { goal: item.target } });
}
const accounts = computed(() => {
  return noteAccounts.filter(account => settings.value.activeAccounts.includes(account.id))
    .map(account => ({ ...account, balance: balances.value[account.id] ?? 0 }));
});
const spendableBalance = computed(() => accounts.value.filter(account => account.id !== 'savings').reduce((sum, account) => sum + account.balance, 0));
const balancesReady = computed(() => ready.value && !storageError.value);
const latestAccount = computed(() => notes.value.at(-1)?.account);
const totals = computed(() => summarizeNotes(notes.value, today.value));
const summaryCards = computed(() => [
  { label: "Saldo Nyata", value: balancesReady.value ? formatRupiah(totalBalance.value) : "—", helper: "Total semua dompet, termasuk tabungan", icon: "account_balance_wallet", tone: "neutral" },
  { label: "Uang Aman Dipakai", value: balancesReady.value ? formatRupiah(spendableBalance.value) : "—", helper: "Saldo dompet aktif di luar tabungan; belum termasuk tagihan", icon: "verified_user", tone: "primary" },
  { label: "Pengeluaran Hari Ini", value: balancesReady.value ? formatRupiah(totals.value.todayExpenses) : "—", helper: "Total catatan pengeluaran hari ini", icon: "receipt_long", tone: "neutral", danger: true },
]);

const budgets = computed(() => summarizeBudgets(monthlyBudgets.value, notes.value, today.value.slice(0, 7), today.value, catalog.value).allocated.map(item => ({
  ...item,
  status: item.status === 'reached' || item.status === 'exceeded' ? 'low' : item.status,
  detail: item.remaining < 0 ? t('Lebih ') + formatRupiah(-item.remaining) : t('Sisa ') + formatRupiah(item.remaining),
})));

const recentNotes = computed(() => [...notes.value]
  .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)));
const recentPageSize = 4;
const recentPage = ref(1);
const recentPageCount = computed(() => Math.max(1, Math.ceil(recentNotes.value.length / recentPageSize)));
const currentRecentPage = computed(() => Math.min(recentPage.value, recentPageCount.value));
const visibleRecentNotes = computed(() => {
  const start = (currentRecentPage.value - 1) * recentPageSize;
  return recentNotes.value.slice(start, start + recentPageSize);
});
const recentList = ref<HTMLUListElement | null>(null);
watch(recentPageCount, count => { recentPage.value = Math.min(recentPage.value, count); });
watch(currentRecentPage, () => { if (recentList.value) recentList.value.scrollTop = 0; });
watch(() => user.value?.sub, () => { recentPage.value = 1; });
const toast = ref('');
const undoId = ref<string | null>(null);
const undoError = ref('');
function saved(note: SavedNote) {
  toast.value = note.pendingSync ? 'Catatan tersimpan di perangkat — Menunggu sinkronisasi' : 'Catatan tersimpan';
  undoId.value = note.pendingSync ? null : note.id;
  undoError.value = '';
}
function updated(note: MoneyNote) {
  historyOverview.value?.afterUpdate(note);
  toast.value = historyPage.value ? '' : 'Catatan diperbarui';
  undoId.value = null;
  undoError.value = '';
}
function deleted() {
  toast.value = historyPage.value ? '' : 'Catatan dihapus';
  undoId.value = null;
  undoError.value = '';
}
async function removeHistory(note: MoneyNote) { await remove(note.id, note); }
async function undo() {
  if (!undoId.value) return;
  try {
    await remove(undoId.value);
    undoId.value = null;
    toast.value = 'Catatan diurungkan';
    undoError.value = '';
  } catch (error) {
    undoError.value = error instanceof Error ? error.message : 'Catatan belum bisa diurungkan. Coba lagi.';
  }
}
function dismissToast() {
  toast.value = '';
  undoId.value = null;
  undoError.value = '';
}
function categoryFor(note: MoneyNote) {
  return catalog.value[note.type].find(category => category.id === note.category) ?? { label: 'Kategori tidak tersedia', icon: 'category' };
}
function dateLabel(date: string) {
  return date === today.value ? t('Hari ini') : new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date + 'T12:00:00'));
}
watch(() => user.value?.sub, () => { noteDialog.value?.close(); receiptViewer.value?.close(); dismissToast(); });
// Close the topmost editors/viewers before their underlying detail panel restores page scrolling.
onBeforeUnmount(() => {
  noteDialog.value?.close();
  receiptViewer.value?.close();
  historyOverview.value?.close();
});



const navigation = computed(() => [
  { label: "Beranda", icon: "home" },
  { label: "Riwayat", icon: "history" },
  { label: "Anggaran", icon: "account_balance_wallet" },
  { label: "Tabungan", icon: "savings" },
  { label: "Asisten", icon: "✦", dialog: true },
  { label: "Pengaturan", icon: "settings" },
].filter(item => !item.dialog || user.value?.sub));
const mobileNavigation = computed(() => navigation.value.filter(item => !item.dialog));
</script>

<template>
  <div class="dashboard-page">
    <h1 data-testid="page-title" class="sr-only">{{ t("Dompet Santai") }}</h1>
    <header class="topbar" :class="{ 'topbar--scrolled': navScrolled }">
      <button class="profile-trigger" type="button" :aria-label="t('Edit profil')" aria-haspopup="dialog" @click="profileDialog?.open()"><ProfileAvatar class="avatar" :src="profileImage" :alt="t('Foto profil')" /></button>
      <div class="dashboard-brand"><BrandMark /><strong>{{ t('Dompet Santai') }}</strong></div>
      <div class="header-icon-actions">
        <ThemeToggle />
        <button class="icon-button notification-trigger" :aria-label="t('Lihat notifikasi')" aria-haspopup="dialog" @click="openNotifications" type="button">
          <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
          <span v-if="unreadNotifications" class="notification-badge" :aria-label="t('{count} notifikasi belum dibaca', { count: unreadNotifications })">{{ unreadNotifications > 99 ? '99+' : unreadNotifications }}</span>
        </button>
      </div>
    </header>

    <aside class="desktop-sidebar" :aria-label="t('Navigasi desktop')">
      <div class="desktop-sidebar__brand">
        <button
          class="profile-trigger desktop-sidebar__profile"
          type="button"
          :aria-label="t('Lihat profil')"
          aria-haspopup="dialog"
          @click="profileDialog?.open()"
        >
          <ProfileAvatar :src="profileImage" :alt="t('Foto profil')" />
          <span class="desktop-sidebar__profile-copy">
            <strong v-if="profileName" class="desktop-sidebar__profile-name" :title="profileName">{{ profileName }}</strong>
            <span class="desktop-sidebar__profile-label">{{ t('Lihat profil') }}</span>
          </span>
        </button>
      </div>
      <nav class="desktop-sidebar__nav">
        <button
          v-for="item in navigation"
          :key="item.label"
          type="button"
          :class="{ 'desktop-sidebar__item--active': menuActive(item.label), 'history-nav-item': item.label === 'Riwayat' }"
          class="desktop-sidebar__item"
          :aria-haspopup="item.dialog ? 'dialog' : undefined"
          :aria-current="menuActive(item.label) ? 'page' : undefined" @click="navigateMenu(item.label)"
        >
          <span :class="item.dialog ? 'assistant-nav-icon' : 'material-symbols-outlined'" aria-hidden="true">{{ item.icon }}</span>
          <span>{{ t(item.label) }}</span>
        </button>
      </nav>
      <div class="desktop-sidebar__settings">
        <button class="desktop-sidebar__logout" type="button" @click="profileDialog?.openLogout()">
          <span class="material-symbols-outlined" aria-hidden="true">logout</span>
          <span>{{ t("Keluar akun") }}</span>
        </button>
      </div>
    </aside>

    <header class="desktop-header">
      <div class="desktop-header__identity">
        <BrandMark class="desktop-header__logo" />
        <h2 class="dashboard-brand"><strong>{{ t("Dompet Santai") }}</strong></h2>
        <p class="desktop-greeting" :title="greetingText + greetingName + greetingStatus">
          <span class="desktop-greeting__icon material-symbols-outlined" aria-hidden="true">{{ timeGreeting.icon }}</span>
          <span class="desktop-greeting__text"><span>{{ greetingText }}</span><strong v-if="greetingName">{{ greetingName }}</strong><span>{{ greetingStatus }}</span></span>
        </p>
      </div>
      <div class="desktop-header__actions">
        <div class="header-icon-actions">
          <ThemeToggle />
          <button class="icon-button notification-trigger" :aria-label="t('Lihat notifikasi')" aria-haspopup="dialog" @click="openNotifications" type="button">
            <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
            <span v-if="unreadNotifications" class="notification-badge" :aria-label="t('{count} notifikasi belum dibaca', { count: unreadNotifications })">{{ unreadNotifications > 99 ? '99+' : unreadNotifications }}</span>
          </button>
        </div>
        <button class="desktop-add-note" type="button" :aria-label="t('Tambah Catatan')" @click="noteDialog?.open()">
          <span class="material-symbols-outlined">add</span
          ><span>{{ t("Tambah Catatan") }}</span>
        </button>
      </div>
    </header>

    <PendingNotesCard />
    <aside v-if="readOnlyOffline" class="preview-notice offline-snapshot-notice" role="status">{{ t("Salinan data terakhir dari perangkat ini. Perubahan data memerlukan koneksi; catatan baru akan disimpan ke antrean.") }}</aside>
    <main v-if="!budgetPage && !historyPage && !savingsPage && !settingsPage" class="dashboard-content home-content">
      <header class="home-heading" aria-labelledby="home-title">
        <div class="home-heading__eyebrow-row">
          <p class="home-heading__tagline eyebrow">{{ t('Langkah kecil, keuangan lebih tenang') }}</p>
          <div class="page-date page-date--compact page-date--full"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span><time :datetime="today">{{ currentDateLabel }}</time></div>
        </div>
        <h2 id="home-title">{{ t('Beranda') }}</h2>
        <p class="home-heading__description">{{ t('Catat pengeluaran dan pemasukanmu, satu per satu.') }}</p>
      </header>
      <aside v-if="ready" class="preview-notice note-reminder-notice" role="status">
        <div v-if="showNoteReminder" class="note-reminder-notice__main">
          <span class="note-reminder-notice__message">{{ t("Belum ada catatan hari ini. Luangkan sebentar untuk mencatat keuanganmu.") }}</span>
          <button class="note-reminder-notice__action" type="button" @click="noteDialog?.open()">{{ t("Catat sekarang") }}</button>
        </div>
        <p class="note-reminder-notice__balance">
          <span class="material-symbols-outlined" aria-hidden="true">info</span>
          <span>{{ t(notes.length ? 'Saldo awal mengikuti Pengaturan → Dompet dan saldo awal. Ringkasan diperbarui sesuai catatan dan tabunganmu.' : 'Belum ada transaksi. Saldo dimulai dari angka yang kamu masukkan saat onboarding; kamu bisa mengubahnya kapan saja di Pengaturan → Dompet dan saldo awal.') }}</span>
        </p>
      </aside>
      <p v-if="categoriesError || storageError" class="notes-error" role="alert">{{ t(categoriesError || storageError) }}</p>
      <section class="summary-grid" :aria-label="t('Ringkasan keuangan')">
        <article
          v-for="card in summaryCards"
          :key="card.label"
          class="summary-card"
          :class="[
            `summary-card--${card.tone}`,
            { 'summary-card--danger': card.danger },
          ]"
        >
          <span v-if="card.tone === 'primary'" class="summary-card__mascot" aria-hidden="true">
            <span class="summary-card__mascot-ear summary-card__mascot-ear--left"></span>
            <span class="summary-card__mascot-ear summary-card__mascot-ear--right"></span>
            <span class="summary-card__mascot-slot"></span>
            <span class="summary-card__mascot-eyes"><i></i><i></i></span>
            <span class="summary-card__mascot-snout"><i></i><i></i></span>
            <span class="summary-card__mascot-foot summary-card__mascot-foot--left"></span>
            <span class="summary-card__mascot-foot summary-card__mascot-foot--right"></span>
            <span class="summary-card__mascot-coin">{{ t("Rp") }}</span>
          </span>
          <div class="summary-card__label">
            <span class="material-symbols-outlined">{{ card.icon }}</span>
            <span>{{ t(card.label) }}</span>
          </div>
          <div>
            <p class="summary-card__value">{{ card.value }}</p>
            <p v-if="card.helper" class="summary-card__helper">
              <span
                v-if="card.tone === 'primary'"
                class="material-symbols-outlined"
                >info</span
              >
              {{ t(card.helper) }}
            </p>
          </div>
        </article>
      </section>

      <div class="home-overview-row">
        <MonthlySummaryChart v-if="balancesReady" :notes="notes" :today="today" />
        <section class="budget-section widget-card" aria-labelledby="budget-title">
          <div class="section-heading">
            <h2 id="budget-title">{{ t("Kondisi Anggaran") }}</h2>
            <button class="dashboard-view-link" type="button" @click="navigateTo('/anggaran')"><span class="material-symbols-outlined" aria-hidden="true">visibility</span><span>{{ t("Lihat Semua") }}</span></button>
          </div>
          <p v-if="budgetError" class="notes-error" role="alert">{{ t(budgetError) }}</p>
          <p v-else-if="!budgetsReady || !ready" class="notes-count">{{ t("Memuat anggaran...") }}</p>
          <DashboardEmptyState v-else-if="!budgets.length" icon="account_balance_wallet" message="Belum ada anggaran bulan ini." action-label="Atur Anggaran" to="/anggaran" />
          <CardPagination v-else numbered :items="budgets" :page-size="2" :label="t('Kondisi Anggaran')" :reset-key="`${user?.sub}:${today.slice(0, 7)}`" v-slot="{ items }">
          <div class="budget-list">
            <article
              v-for="budget in items"
              :key="budget.id"
              class="budget-card"
              :class="`budget-card--${budget.status}`"
            >
              <div class="budget-card__topline">
                <div class="budget-card__name">
                  <span class="budget-icon material-symbols-outlined">{{
                    budget.icon
                  }}</span>
                  <span>{{ categoryLabel(budget) }}</span>
                </div>
                <span class="budget-card__detail">{{ budget.detail }}</span>
              </div>
              <div class="progress-track" aria-hidden="true">
                <span
                  class="progress-value"
                  :style="{ width: `${budget.progress}%` }"
                />
              </div>
            </article>
          </div>
          </CardPagination>

        </section>
      </div>

      <aside class="side-widgets home-side-widgets">
          <BillsCard :bills="billStore" :today="today" :catalog="catalog" :active-accounts="settings.activeAccounts" :ready="ready && categoriesReady" />

          <section
            v-if="savingsReady && homeSavings.length && !savingsError"
            class="widget-card savings-card savings-card--featured"
            aria-labelledby="savings-title"
          >
            <div class="savings-card__heading">
              <h2 id="savings-title">{{ t("Target Tabungan") }}</h2>
              <span class="material-symbols-outlined">flag</span>
            </div>
            <CardPagination numbered hide-single-page :items="homeSavings" :page-size="6" :label="t('Target Tabungan')" :reset-key="user?.sub" v-slot="{ items }">
            <div class="home-savings-list">
            <article v-for="featuredSavings in items" :key="featuredSavings.id" class="home-savings-item">
            <div
              class="savings-progress"
              :aria-label="featuredSavings.name + ' ' + featuredSavings.progress + t(' persen')"
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  class="savings-progress__track"
                  cx="50"
                  cy="50"
                  r="45"
                />
                <circle
                  class="savings-progress__value"
                  :style="{ strokeDashoffset: 282.6 * (1 - featuredSavings.progress / 100) }"
                  cx="50"
                  cy="50"
                  r="45"
                />
              </svg>
              <strong>{{ featuredSavings.progress }}%</strong>
            </div>
            <div class="savings-card__copy">
              <h3>{{ featuredSavings.name }}</h3>
              <p>{{ t("Terkumpul") }} {{ formatRupiah(featuredSavings.balance) }} {{ t("dari") }} {{ formatRupiah(featuredSavings.target) }}</p>
              <p v-if="featuredSavings.archived">{{ t("Diarsipkan") }}</p>
            </div>
            </article>
            </div>
            </CardPagination>
            <NuxtLink class="savings-card__action primary" to="/tabungan"><span class="material-symbols-outlined" aria-hidden="true">add</span><span>{{ t("Kelola Tabungan") }}</span></NuxtLink>
          </section>
          <section v-else class="widget-card savings-card savings-card--empty" aria-labelledby="savings-empty-title">
            <div class="savings-card__heading"><h2 id="savings-empty-title">{{ t("Target Tabungan") }}</h2><span class="material-symbols-outlined" aria-hidden="true">flag</span></div>
            <p v-if="savingsError" role="alert">{{ t(savingsError) }}</p>
            <p v-else-if="!savingsReady">{{ t("Memuat tabungan...") }}</p>
            <DashboardEmptyState v-else icon="savings" message="Belum ada target tabungan. Mulai sisihkan dana untuk tujuanmu." action-label="Buat Target Tabungan" to="/tabungan" />
          </section>
      </aside>
      <section class="recent-notes history-transactions history-transactions--static" aria-labelledby="recent-notes-title">
        <header class="list-heading">
          <h2 id="recent-notes-title">
            <span class="material-symbols-outlined" aria-hidden="true">edit_note</span>
            {{ t("Catatan Terbaru") }}
          </h2>
          <NuxtLink to="/riwayat" class="dashboard-view-link"><span class="material-symbols-outlined" aria-hidden="true">visibility</span><span>{{ t("Lihat semua riwayat") }}</span></NuxtLink>
        </header>
        <ul v-if="visibleRecentNotes.length" ref="recentList" class="history-list">
          <li v-for="(note, index) in visibleRecentNotes" :key="note.id" class="saved-note">
            <h3 v-if="note.date !== visibleRecentNotes[index - 1]?.date" class="history-day">
              <span class="material-symbols-outlined" aria-hidden="true">calendar_today</span>
              {{ dateLabel(note.date) }}
            </h3>
            <div class="history-row">
              <span class="transaction-icon material-symbols-outlined" aria-hidden="true">{{ categoryFor(note).icon }}</span>
              <div class="transaction-copy">
                <strong>{{ note.description || categoryLabel(categoryFor(note)) }}</strong>
                <span>{{ categoryLabel(categoryFor(note)) }} &middot; {{ t(noteAccounts.find(account => account.id === note.account)?.label) }}</span>
                <button v-if="note.receipt" type="button" class="view-receipt" @click="receiptViewer?.open(note.receipt)"><span class="material-symbols-outlined" aria-hidden="true">receipt_long</span>{{ t("Lihat struk") }}</button>
              </div>
              <div class="transaction-values">
                <strong class="transaction-amount" :class="{ 'recent-income': note.type === 'income' }">
                  <span class="sr-only">{{ note.type === 'income' ? t('Pemasukan') : t('Pengeluaran') }}</span>
                  {{ note.type === 'income' ? '+' : '−' }}{{ formatRupiah(note.amount) }}
                </strong>
              </div>
            </div>
          </li>
        </ul>
        <DashboardEmptyState v-else class="recent-notes-empty" icon="edit_note" message="Belum ada catatan keuangan." description="Catatan yang kamu simpan akan muncul di sini. Mulai dari pengeluaran atau pemasukan pertamamu." action-label="Buat catatan pertama" @action="noteDialog?.open()" />
        <NumberedPagination
          v-if="recentNotes.length"
          class="history-pagination"
          show-numbers-on-mobile
          :page="currentRecentPage"
          :page-count="recentPageCount"
          :page-size="recentPageSize"
          :total="recentNotes.length"
          item-label=""
          :navigation-label="t('Halaman {label}', { label: t('Catatan Terbaru') })"
          @change="recentPage = $event"
        />
      </section>
    </main>
    <main v-else-if="settingsPage" class="dashboard-content">
      <SettingsOverview :key="user?.sub" :profile-image="profileImage" @edit-profile="profileDialog?.open()" @draft-change="settingsDirty = $event">
        <template #date><div class="page-date page-date--compact page-date--full"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span><time :datetime="today">{{ currentDateLabel }}</time></div></template>
      </SettingsOverview>
    </main>
    <main v-else-if="savingsPage" class="dashboard-content">
      <SavingsOverview :key="user?.sub" :get-categories="readLatestCategories" :today="today">
        <template #date><div class="page-date page-date--compact page-date--full"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span><time :datetime="today">{{ currentDateLabel }}</time></div></template>
      </SavingsOverview>
    </main>
    <main v-else-if="budgetPage" class="dashboard-content">
      <BudgetOverview :key="user?.sub" :accounts="accounts" :budgets="monthlyBudgets" :notes="notes" :today="today" :ready="ready && budgetsReady && categoriesReady" :error="categoriesError || storageError || budgetError" :catalog="catalog" :save-category="saveCategory" :categories-ready="categoriesReady" :save="saveBudget" @expense="openBudgetExpense">
        <template #date><div class="page-date page-date--compact page-date--full"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span><time :datetime="today">{{ currentDateLabel }}</time></div></template>
      </BudgetOverview>
    </main>
    <main v-else class="dashboard-content">
      <HistoryOverview ref="historyOverview" :key="user?.sub" :notes="notes" :catalog="catalog" :today="today" :openings="openings" :movements="savingsData.movements" :total-balance="totalBalance" :ready="ready && categoriesReady" :error="categoriesError || storageError" :remove="removeHistory" @add="noteDialog?.open()" @edit="noteDialog?.edit($event)" @deleted="deleted">
        <template #date><div class="page-date page-date--compact page-date--full"><span class="material-symbols-outlined" aria-hidden="true">calendar_month</span><time :datetime="today">{{ currentDateLabel }}</time></div></template>
        <template #notification>
          <div v-if="toast" class="note-toast note-toast--inline">
            <div class="note-toast__row">
              <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
              <span role="status">{{ t(toast) }}</span>
              <button v-if="undoId" type="button" class="undo-note" @click="undo">{{ t("Urungkan") }}</button>
              <button type="button" class="dismiss-toast" :aria-label="t('Tutup pemberitahuan')" @click="dismissToast"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
            </div>
            <p v-if="undoError" class="notes-error" role="alert">{{ t(undoError) }}</p>
          </div>
        </template>
      </HistoryOverview>
    </main>
    <AssistantDialog v-if="user?.sub" ref="assistantDialog" :key="user.sub" />
    <NotificationPanel ref="notificationPanel" :items="notifications" :read="readNotifications" :owner="notificationOwner" :loading="notificationLoading" :warning="notificationWarning" :storage-warning="notificationStorageWarning" @select="selectNotification" @mark-all="markNotifications(notifications)" @settings="navigateTo('/pengaturan#pengingat')" @refresh="refreshNotifications" />
    <ProfileDialog ref="profileDialog" :image="profileImage" :save-photo="savePhoto" />
    <ReceiptViewer ref="receiptViewer" />
    <AddNoteDialog ref="noteDialog" :save="save" :update="update" :ready="ready && categoriesReady" :catalog="catalog" :save-category="saveCategory" :categories-ready="categoriesReady" :accounts="accounts" :default-account="latestAccount" :budgets="monthlyBudgets" :save-budget="saveBudget" :budgets-ready="budgetsReady" :budget-error="budgetError" :notes="notes" :transfers="transfers" :openings="openings" :active-accounts="settings.activeAccounts" @saved="saved" @updated="updated" />
    <div v-if="toast && !historyPage" class="note-toast">
      <div class="note-toast__row">
        <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
        <span role="status">{{ t(toast) }}</span>
        <button v-if="undoId" type="button" class="undo-note" @click="undo">{{ t("Urungkan") }}</button>
        <button type="button" class="dismiss-toast" :aria-label="t('Tutup pemberitahuan')" @click="dismissToast"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
      </div>
      <p v-if="undoError" class="notes-error" role="alert">{{ t(undoError) }}</p>
    </div>

    <div v-if="!settingsPage || !settingsDirty" class="mobile-quick-actions">
      <div v-if="user?.sub" class="mobile-quick-action">
        <button class="mobile-quick-action-button" type="button" :aria-label="t('Asisten')" aria-haspopup="dialog" @click="navigateMenu('Asisten')">
          <span aria-hidden="true">✦</span>
        </button>
        <span class="mobile-quick-action-tooltip" role="tooltip">{{ t('Asisten') }}</span>
      </div>
      <div class="mobile-quick-action">
        <button class="mobile-quick-action-button add-note" type="button" :aria-label="t('Tambah Catatan')" aria-haspopup="dialog" @click="noteDialog?.open()">
          <span aria-hidden="true">+</span>
        </button>
        <span class="mobile-quick-action-tooltip" role="tooltip">{{ t('Tambah Catatan') }}</span>
      </div>
    </div>
    <nav class="bottom-nav" :aria-label="t('Navigasi utama')">
      <button
        v-for="item in mobileNavigation"
        :key="item.label"
        type="button"
        :class="{ 'bottom-nav__item--active': menuActive(item.label), 'history-nav-item': item.label === 'Riwayat' }"
        class="bottom-nav__item"
        :aria-current="menuActive(item.label) ? 'page' : undefined" @click="navigateMenu(item.label)"
      >
        <span class="material-symbols-outlined" aria-hidden="true">{{ item.icon }}</span
        ><span>{{ t(item.label) }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.notification-trigger { position: relative; }
.notification-badge { position: absolute; top: -.2rem; right: -.25rem; display: grid; place-items: center; min-width: 1.15rem; height: 1.15rem; padding: 0 .2rem; box-sizing: border-box; border: 2px solid var(--surface); border-radius: 1rem; color: #fff; background: #c44242; font-size: .6rem; font-weight: 800; line-height: 1; }
.home-savings-item { display: grid; grid-template-columns: 4.5rem minmax(0, 1fr); align-items: center; gap: 1rem; padding-block: 1rem; }
.home-savings-item + .home-savings-item { border-top: 1px solid var(--line); }
.savings-card--featured { display: flex; flex-direction: column; }
.savings-card--featured :deep(.paginated-card) { display: flex; flex: 1; flex-direction: column; }
.home-savings-list { margin-top: var(--home-space, .8rem); }
.savings-card--empty { display: flex; flex-direction: column; }
.savings-card__action { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.75rem; margin-top: 1rem; padding: .65rem 1rem; border: 0; border-radius: .75rem; color: #fff; font-size: .78rem; font-weight: 800; text-decoration: none; box-shadow: 0 .3rem .7rem rgb(70 48 115 / 18%); }
.savings-card__action .material-symbols-outlined { font-size: 1.1rem; }
.savings-card__action:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.home-savings-item .savings-progress { width: 4.5rem; height: 4.5rem; margin: 0; }
.home-savings-item .savings-progress strong { font-size: .9rem; }
.home-savings-item .savings-card__copy { min-width: 0; text-align: left; }
.home-savings-item .savings-card__copy h3 { overflow-wrap: anywhere; }
.note-toast.note-toast--inline { position: static; width: auto; max-width: none; transform: none; margin: 1rem 0; box-shadow: none; }
.budget-card__name { min-width: 0; }
.budget-card__name > span:last-child { min-width: 0; overflow-wrap: anywhere; }
.preview-notice { display: flex; align-items: flex-start; gap: .5rem; margin: 1rem 0 0; padding: .75rem .85rem; border: 1px solid var(--line); border-radius: .65rem; color: var(--muted); background: var(--surface); font-size: .73rem; line-height: 1.6; }
.preview-notice .material-symbols-outlined { flex: none; margin-top: .1rem; color: var(--teal); font-size: 1.1rem; }
.offline-snapshot-notice { margin-inline: var(--page-gutter); }
@media (min-width: 64rem) { .offline-snapshot-notice { margin-left: calc(17.5rem + var(--page-gutter)); } }
.notes-error { color: var(--danger); font-size: .78rem; line-height: 1.5; }
.recent-notes { min-height: 36rem; }
.recent-notes .list-heading { flex-wrap: wrap; }
.recent-notes .dashboard-view-link { margin-inline-start: auto; }
.recent-notes > .recent-notes-empty { padding-inline: var(--history-list-gutter); }
.recent-income { color: var(--teal); }
.view-receipt { display: inline-flex; align-items: center; gap: .25rem; min-height: 2rem; margin-top: .2rem; padding: .25rem .4rem; border: 1px solid var(--line); border-radius: .4rem; color: var(--teal); background: var(--canvas); font: inherit; font-size: .7rem; cursor: pointer; }
.view-receipt .material-symbols-outlined { font-size: 1rem; }
.view-receipt:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
html.theme-dark .view-receipt { color: var(--teal); }
.notes-count { color: var(--muted); font-size: .72rem; line-height: 1.5; }
.note-toast { position: fixed; bottom: 2rem; left: calc(50% + 8.75rem); z-index: 40; width: max-content; max-width: min(32rem, calc(100% - 2rem)); transform: translateX(-50%); padding: .75rem 1rem; border: 1px solid var(--line); border-radius: .85rem; color: var(--ink); background: var(--surface); box-shadow: 0 .5rem 2rem rgb(0 0 0 / 18%); }
.note-toast__row { display: flex; align-items: center; gap: .65rem; font-size: .78rem; }
.note-toast__row > .material-symbols-outlined { color: var(--teal); font-size: 1.25rem; }
.note-toast button { min-height: 2rem; padding: .3rem; border: 0; background: transparent; color: var(--teal); font: inherit; font-weight: 800; cursor: pointer; }
.note-toast .dismiss-toast { display: grid; place-items: center; color: var(--muted); }
.dismiss-toast .material-symbols-outlined { font-size: 1.1rem; }
.note-toast button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
@media (width < 64rem) { .note-toast { bottom: calc(13.15rem + var(--bottom-nav-safe-padding)); left: 50%; } }
@media (max-width: 480px) {
  .note-toast { padding: .5rem .65rem; }
  .note-toast__row { gap: .4rem; font-size: .72rem; }
}
.dashboard-page {
  --header-gap: clamp(.5rem, 1.5vw, .75rem);
  --bottom-nav-padding: .75rem;
  --bottom-nav-safe-padding: max(0px, calc(env(safe-area-inset-bottom) - var(--bottom-nav-padding)));
  --teal: #006a61;
  --teal-dark: #005149;
  --teal-pale: #d2f1e9;
  --ink: #1a1c1b;
  --muted: #5d6561;
  --line: #dfe4e0;
  --canvas: #fafbf8;
  --surface: #fff;
  --warm: #816000;
  --warning: #8c5100;
  --danger: #ba1a1a;
  min-height: 100vh;
  padding-bottom: calc(7.5rem + var(--bottom-nav-safe-padding));
  color: var(--ink);
  background: var(--canvas);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: var(--header-gap);
  height: 4.25rem;
  padding: 0 1.25rem;
  background: rgb(250 251 248 / 92%);
  backdrop-filter: blur(12px);
}
.topbar::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 1px;
  background: var(--line);
  opacity: 0;
  pointer-events: none;
  transition: opacity .15s ease;
}
.topbar--scrolled::after { opacity: 1; }
@media (prefers-reduced-motion: reduce) { .topbar::after { transition: none; } }
.page-date { display: inline-flex; align-items: center; gap: .45rem; width: fit-content; max-width: 100%; padding: .4rem .7rem; border: 1px solid color-mix(in srgb, var(--teal) 16%, var(--line)); border-radius: .7rem; color: var(--muted); background: color-mix(in srgb, var(--teal) 5%, var(--surface)); font-size: .73rem; font-weight: 700; line-height: 1.35; text-transform: capitalize; }
.page-date--compact { padding: .35rem .55rem; font-size: .68rem; white-space: nowrap; }
.page-date--full { gap: .25rem; padding: .25rem .4rem; font-size: .58rem; }
.page-date--full .material-symbols-outlined { font-size: .85rem; }
.page-date .material-symbols-outlined { color: var(--teal); font-size: 1rem; }
@media (min-width: 64rem) {
  .page-date--full { font-size: calc(.58rem + 2px); }
}
.profile-trigger { display: grid; place-items: center; flex-shrink: 0; min-width: 44px; min-height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent; cursor: pointer; }
.profile-trigger:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.dashboard-brand { display: flex; min-width: 0; align-items: center; gap: var(--header-gap); }
.dashboard-brand strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.topbar .dashboard-brand {
  --brand-mark-size: 1.75rem;
  color: var(--teal);
  font-size: .8125rem;
  font-weight: 800;
}
.topbar .dashboard-brand strong { white-space: normal; }
.avatar {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  object-fit: cover;
}
.icon-button {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border: 0;
  border-radius: 999px;
  color: var(--muted);
  background: transparent;
  cursor: pointer;
}
.icon-button:hover {
  background: #edf1ed;
}
.assistant-nav-icon { width: 1.2rem; flex: none; font-size: 1.2rem; line-height: 1; text-align: center; }
.header-icon-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: .375rem;
}
.header-icon-actions .notification-trigger,
.header-icon-actions :deep(.theme-toggle) {
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
}
.desktop-sidebar {
  display: none;
}
.desktop-header {
  display: none;
}
.dashboard-content {
  width: min(100%, 74rem);
  margin: 0 auto;
  padding: 1.15rem 1.25rem 2rem;
}
.home-heading__eyebrow-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.home-heading__tagline {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  color: var(--teal);
  font-size: .7rem;
  line-height: 1.6;
  font-weight: 800;
  letter-spacing: .04em;
}
.home-heading__eyebrow-row > .page-date { flex: 0 0 auto; margin-left: auto; }
.home-heading h2 { margin: .5rem 0; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.04em; }
.home-heading__description {
  margin: 0;
  color: var(--muted);
  font-size: .84rem;
  line-height: 1.5;
}
@media (max-width: 640px) {
  .home-heading__eyebrow-row { gap: .35rem; }
  .home-heading__tagline { font-size: .58rem; letter-spacing: 0; }
}
.summary-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
  margin-top: 1.4rem;
}
.summary-card {
  position: relative;
  display: flex;
  min-height: 7.5rem;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: var(--surface);
}
.summary-card--primary {
  border-color: var(--teal);
  color: #fff;
  background: var(--teal);
}
.summary-card--primary::after {
  position: absolute;
  right: -1.25rem;
  bottom: -1.25rem;
  width: 5.75rem;
  height: 5.75rem;
  border: 0.75rem solid rgb(255 255 255 / 12%);
  border-radius: 999px;
  content: "";
}
.summary-card__label {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 700;
}
.summary-card__label .material-symbols-outlined {
  color: var(--teal);
  font-size: 1.2rem;
}
.summary-card--primary .summary-card__label,
.summary-card--primary .summary-card__label .material-symbols-outlined {
  color: rgb(255 255 255 / 78%);
}
.summary-card--danger .summary-card__label .material-symbols-outlined {
  color: var(--danger);
}
.summary-card__value {
  position: relative;
  z-index: 1;
  margin: 0;
  font-size: 1.5rem;
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.05em;
}
.summary-card__helper {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.2rem;
  margin: 0.45rem 0 0;
  color: var(--muted);
  font-size: 0.69rem;
}
.summary-card--primary .summary-card__helper {
  color: rgb(255 255 255 / 75%);
}
.summary-card__helper .material-symbols-outlined {
  font-size: 0.9rem;
}
.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  margin-top: 1.65rem;
}
.budget-section,
.side-widgets {
  min-width: 0;
}
.section-heading,
.savings-card__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-heading h2,
.widget-card h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.section-heading button {
  padding: 0.2rem 0;
  border: 0;
  color: var(--teal);
  background: transparent;
  font: inherit;
  font-size: 0.71rem;
  font-weight: 800;
  cursor: pointer;
}
.budget-list {
  display: grid;
  gap: 0.55rem;
  margin-top: 0.8rem;
}
.budget-card {
  padding: 0.8rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: var(--surface);
}
.budget-card--low {
  border-color: #f2c6c4;
  background: #fff9f9;
}
.budget-card__topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.budget-card__name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.76rem;
  font-weight: 800;
}
.budget-icon {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 999px;
  color: var(--warm);
  background: #fff1c4;
  font-size: 1.1rem;
}
.budget-card--near-limit .budget-icon {
  color: var(--warning);
  background: #ffdcc1;
}
.budget-card--low .budget-icon {
  color: var(--danger);
  background: #ffdad6;
}
.budget-card__detail {
  font-size: 0.65rem;
  font-weight: 800;
  color: var(--warm);
}
.budget-card--near-limit .budget-card__detail {
  color: var(--warning);
}
.budget-card--low .budget-card__detail {
  color: var(--danger);
}
.progress-track {
  height: 0.36rem;
  margin-top: 0.65rem;
  overflow: hidden;
  border-radius: 999px;
  background: #e8ece8;
}
.progress-value {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--warm);
}
.budget-card--near-limit .progress-value {
  background: var(--warning);
}
.budget-card--low .progress-value {
  background: var(--danger);
}
.weekly-summary {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
  padding: 0.9rem;
  border: 1px solid #d8e8ce;
  border-radius: 0.75rem;
  background: #f0faeb;
}
.weekly-summary__icon {
  color: #48752c;
  font-size: 1.2rem;
  font-variation-settings: "FILL" 1;
}
.weekly-summary h3 {
  margin: 0;
  font-size: 0.73rem;
  font-weight: 800;
}
.weekly-summary p {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.68rem;
  line-height: 1.5;
}
.weekly-summary strong {
  color: #48752c;
}
.side-widgets {
  display: grid;
  gap: 1rem;
}
.widget-card {
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 0.75rem;
  background: var(--surface);
}
.bill-list {
  display: grid;
  gap: 0.5rem;
  margin: 0.65rem 0 0;
  padding: 0;
  list-style: none;
}
.bill-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.45rem;
}
.bill-row__label {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.bill-icon {
  display: grid;
  width: 2.15rem;
  height: 2.15rem;
  place-items: center;
  border-radius: 0.5rem;
  color: var(--muted);
  background: #edf0ec;
  font-size: 1.15rem;
}
.bill-row h3,
.savings-card__copy h3 {
  margin: 0;
  font-size: 0.72rem;
  font-weight: 800;
}
.bill-row p,
.savings-card__copy p {
  margin: 0.18rem 0 0;
  color: var(--muted);
  font-size: 0.63rem;
}
.bill-row strong {
  font-size: 0.7rem;
  white-space: nowrap;
}
.savings-card__heading > .material-symbols-outlined {
  color: var(--teal);
}
.savings-progress {
  position: relative;
  display: grid;
  width: 8rem;
  height: 8rem;
  margin: 1rem auto 0.7rem;
  place-items: center;
}
.savings-progress svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.savings-progress circle {
  fill: none;
  stroke-width: 8;
}
.savings-progress__track {
  stroke: #e8ece8;
}
.savings-progress__value {
  stroke: var(--teal);
  stroke-linecap: round;
  stroke-dasharray: 282.7;
  stroke-dashoffset: 107.4;
}
.savings-progress strong {
  font-size: 1.5rem;
  letter-spacing: -0.06em;
}
.savings-card__copy {
  text-align: center;
}
.mobile-quick-actions {
  position: fixed;
  inset-inline-end: 1.25rem;
  bottom: calc(6.65rem + var(--bottom-nav-safe-padding));
  z-index: 30;
  display: grid;
  justify-items: end;
  gap: .5rem;
}
.mobile-quick-action { position: relative; }
.mobile-quick-action-button {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid var(--field-border, var(--line));
  border-radius: 50%;
  color: var(--teal-dark);
  background: var(--teal-soft);
  box-shadow: 0 .35rem 1.2rem rgb(0 0 0 / 16%);
  font: inherit;
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1;
  cursor: pointer;
}
.mobile-quick-action-button:hover { border-color: var(--teal); }
.mobile-quick-action-button:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.mobile-quick-action-tooltip {
  position: absolute;
  inset-inline-end: 100%;
  top: 50%;
  transform: translateY(-50%);
  padding: .3rem .55rem;
  border: 1px solid var(--line);
  border-radius: .5rem;
  color: var(--ink);
  background: var(--surface);
  font-size: .75rem;
  font-weight: 800;
  white-space: nowrap;
  visibility: hidden;
}
.mobile-quick-action:hover .mobile-quick-action-tooltip,
.mobile-quick-action-button:focus-visible + .mobile-quick-action-tooltip { visibility: visible; }
.add-note { color: #fff; background: var(--teal); }
.bottom-nav {
  position: fixed;
  inset-inline: clamp(.75rem, 4vw, 1.25rem);
  bottom: 0.75rem;
  z-index: 25;
  display: flex;
  justify-content: space-around;
  padding: var(--bottom-nav-padding) clamp(.375rem, 2vw, .75rem);
  padding-bottom: calc(var(--bottom-nav-padding) + var(--bottom-nav-safe-padding));
  border: 1px solid #edf0ec;
  border-radius: 0.85rem;
  background: rgb(255 255 255 / 96%);
  box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 7%);
  backdrop-filter: blur(12px);
}
.bottom-nav__item {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  max-width: 6rem;
  min-height: 2.75rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.18rem;
  padding: .375rem clamp(.25rem, 1vw, .5rem);
  border: 0;
  color: var(--muted);
  background: transparent;
  font: inherit;
  font-size: 0.56rem;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.bottom-nav__item .material-symbols-outlined {
  font-size: 1.18rem;
}
.bottom-nav__item--active {
  color: var(--teal);
  font-weight: 800;
}
.bottom-nav__item--active .material-symbols-outlined {
  font-variation-settings: "FILL" 1;
}
html.theme-dark .dashboard-page {
  --teal: #b69afa;
  --teal-dark: #d0bdff;
  --teal-pale: #35294f;
  --ink: #e1e4e1;
  --muted: #c0c8c4;
  --line: #423a50;
  --canvas: #121615;
  --surface: #1c2120;
  --warm: #f5d67c;
  --warning: #a9c7ff;
  --danger: #ffb4ab;
}
.theme-dark .topbar,
.theme-dark .desktop-header {
  background: rgb(18 22 21 / 92%);
  border-color: var(--line);
}
.theme-dark .summary-card--primary {
  border-color: var(--teal);
  background: #0f6b62;
}
.theme-dark .budget-card--low {
  border-color: #7b3a38;
  background: #2a1b1b;
}
.theme-dark .budget-card--safe .budget-icon {
  color: var(--teal);
  background: #174b29;
}
.theme-dark .budget-card--near-limit .budget-icon {
  color: #a9c7ff;
  background: #1c355d;
}
.theme-dark .weekly-summary {
  border-color: var(--teal);
  background: #1b3623;
}
.theme-dark .bill-icon {
  color: #d3dad6;
  background: #2c3431;
}
.theme-dark .bottom-nav {
  border-color: var(--line);
  background: rgb(28 33 32 / 96%);
}
.theme-dark .progress-track,
.theme-dark .savings-progress__track {
  background: #36403d;
  stroke: #36403d;
}
.theme-dark .savings-progress__value {
  stroke: var(--teal);
}
.theme-dark .desktop-sidebar {
  border-color: var(--line);
  background: #1c2120;
}
.theme-dark .desktop-sidebar__item:hover,
.theme-dark .desktop-sidebar__profile:hover,
.theme-dark .desktop-sidebar__logout:hover {
  background: #293431;
}
.theme-dark .desktop-sidebar__item--active {
  background: #1e4d47;
}
.theme-dark .desktop-add-note {
  color: #211832;
  background: #74d9cb;
}
.theme-dark .icon-button {
  color: #d8e0dc;
}
@media (min-width: 48rem) {
  .content-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
  .dashboard-content {
    padding: 1.75rem 2rem 3rem;
  }
  .topbar {
    height: 4.75rem;
    padding: 0 2rem;
  }
  .summary-grid {
    grid-template-columns: repeat(3, 1fr);
  }
  .summary-card {
    min-height: 9rem;
  }
}
@media (min-width: 64rem) {
  .dashboard-page {
    min-height: 100vh;
    padding-bottom: 0;
  }
  .desktop-sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 30;
    display: flex;
    width: 17.5rem;
    flex-direction: column;
    padding: 1.75rem 1rem;
    border-right: 1px solid var(--line);
    background: var(--surface);
  }
  .desktop-sidebar__brand {
    display: flex;
    align-items: center;
  }
  .desktop-sidebar__profile {
    grid-template-columns: auto minmax(0, 1fr);
    justify-items: start;
    gap: var(--header-gap);
    color: var(--ink);
    font: inherit;
    text-align: start;
  }
  .desktop-sidebar__profile img {
    width: 3rem;
    height: 3rem;
    border-radius: 50%;
    object-fit: cover;
  }
  .desktop-sidebar__profile-copy {
    display: grid;
    min-width: 0;
    max-width: 100%;
    gap: .2rem;
    line-height: 1.3;
  }
  .desktop-sidebar__profile-name {
    overflow: hidden;
    font-size: .875rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .desktop-sidebar__profile-label {
    color: var(--muted);
    font-size: .75rem;
  }
  .desktop-sidebar__nav {
    display: grid;
    gap: 0.25rem;
    margin-top: 2.2rem;
  }
  .desktop-sidebar__item {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    border: 0;
    color: var(--muted);
    background: transparent;
    font: inherit;
    font-size: 0.78rem;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
  }
  .desktop-sidebar__item:hover,
  .desktop-sidebar__profile:hover,
  .desktop-sidebar__logout:hover {
    background: #eff4f1;
  }
  .desktop-sidebar__item--active {
    color: var(--teal);
    background: var(--teal-pale);
  }
  .desktop-sidebar__item .material-symbols-outlined {
    font-size: 1.2rem;
  }
  .desktop-sidebar__settings {
    margin-top: auto;
    padding-top: 1rem;
    border-top: 1px solid var(--line);
  }
  .desktop-sidebar__logout {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    border: 0;
    color: var(--muted);
    background: transparent;
    font: inherit;
    font-size: 0.78rem;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
  }
  .desktop-sidebar__logout .material-symbols-outlined {
    font-size: 1.2rem;
  }
  .desktop-sidebar__logout:focus-visible {
    outline: 3px solid var(--teal);
    outline-offset: 3px;
  }
  .dashboard-content {
    width: auto;
    margin-left: 17.5rem;
    padding: 2.5rem 3rem;
  }
  .content-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
  .side-widgets {
    position: sticky;
    top: 2rem;
  }
  .topbar,
  .bottom-nav,
  .mobile-quick-actions {
    display: none;
  }
}
@media (min-width: 64rem) {
  .desktop-sidebar {
    width: 17.5rem;
    padding: 2rem 0;
  }
  .desktop-sidebar__nav {
    gap: 0;
    margin-top: 0.25rem;
  }
  .desktop-sidebar__item {
    gap: 1rem;
    font-size: 0.78rem;
    font-weight: 500;
  }
  .desktop-sidebar__item--active {
    border-left: 0.25rem solid var(--teal);
    padding-left: 1.25rem;
    background: rgb(0 131 120 / 10%);
    font-weight: 700;
  }
  .desktop-header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--header-gap);
    margin-left: 17.5rem;
    padding: 1.35rem 3rem 1rem;
    border-bottom: 1px solid #e1e3e4;
    background: var(--canvas);
  }
  .desktop-header .dashboard-brand {
    margin: 0;
    font-size: 1.35rem;
    line-height: 1.2;
    letter-spacing: -0.04em;
  }
  .desktop-header__identity {
    --brand-mark-size: 2.25rem;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: var(--header-gap);
    min-width: 0;
  }
  .desktop-header__logo { grid-row: span 2; }
  .desktop-greeting {
    display: flex;
    align-items: center;
    justify-self: start;
    gap: .4rem;
    box-sizing: border-box;
    max-width: 100%;
    margin: .5rem 0 0;
    padding: .15rem .6rem .15rem .25rem;
    border: 1px solid color-mix(in srgb, var(--teal) 24%, var(--line));
    border-radius: 999px;
    background: linear-gradient(105deg, var(--teal-soft), var(--surface));
    color: var(--muted);
    font-size: .75rem;
    line-height: 1.4;
  }
  .desktop-greeting__icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
    background: color-mix(in srgb, var(--teal) 14%, var(--surface));
    color: var(--teal-dark);
    font-size: .875rem;
  }
  .desktop-greeting__text {
    display: flex;
    min-width: 0;
    align-items: baseline;
    white-space: nowrap;
    overflow: hidden;
  }
  .desktop-greeting__text strong {
    min-width: 0;
    margin-inline-start: .3em;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--teal-dark);
    font-weight: 800;
  }
  .desktop-header__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--header-gap);
  }
  .desktop-add-note {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 1rem;
    border: 0;
    border-radius: 0.35rem;
    color: #fff;
    background: var(--teal);
    font: inherit;
    font-size: 0.7rem;
    font-weight: 700;
    cursor: pointer;
  }
  .desktop-add-note .material-symbols-outlined {
    font-size: 1rem;
    font-variation-settings: "FILL" 1;
  }
  .dashboard-content {
    padding-top: 1.25rem;
  }
  .summary-card {
    min-height: 8.1rem;
    border-radius: 0.45rem;
  }
  .summary-card__value {
    font-size: 1.4rem;
  }
  .content-grid {
    gap: 1.5rem;
    margin-top: 1.2rem;
  }
  .section-heading h2,
  .widget-card h2 {
    font-size: 0.93rem;
  }
  .budget-card,
  .widget-card,
  .weekly-summary {
    border-radius: 0.45rem;
  }
  .budget-card--safe .budget-icon {
    color: #006b2d;
    background: #d6f7d5;
  }
  .budget-card--safe .budget-card__detail {
    color: #006b2d;
  }
  .budget-card--safe .progress-value {
    background-color: #006b2d;
  }
  .budget-card--near-limit .budget-icon {
    color: #0058be;
    background: #d8e2ff;
  }
  .budget-card--near-limit .budget-card__detail {
    color: #0058be;
  }
  .budget-card--near-limit .progress-value {
    background-color: #0058be;
  }
  .weekly-summary {
    border-color: #bfe5cb;
    background: #e5f5e9;
  }
  .weekly-summary__icon,
  .weekly-summary strong {
    color: #006b2d;
  }
  .side-widgets {
    gap: 1.5rem;
  }
}
@media (min-width: 64rem) {
  html.theme-dark .dashboard-page {
    --teal: #b69afa;
    --teal-dark: #d0bdff;
    --teal-pale: #35294f;
    --ink: #e1e3e4;
    --muted: #cac4d0;
    --line: #333333;
    --canvas: #121212;
    --surface: #1e1e1e;
    --warm: #b69afa;
    --warning: #a8c7fa;
    --danger: #ffb4ab;
  }
  .theme-dark .desktop-sidebar,
  .theme-dark .desktop-header {
    background: #121212;
    border-color: #333333;
  }
  .theme-dark .desktop-sidebar__item--active {
    border-left-color: var(--teal);
    background: rgb(13 148 136 / 10%);
  }
  .theme-dark .summary-card:not(.summary-card--primary),
  .theme-dark .budget-card,
  .theme-dark .widget-card {
    border-color: #333333;
    background-color: #1e1e1e;
  }
  .theme-dark .summary-card--primary {
    border-color: color-mix(in srgb, var(--teal) 50%, transparent);
    background: #0d9488;
  }
  .theme-dark .summary-card--primary::after {
    border-color: rgb(255 255 255 / 12%);
  }
  .theme-dark .budget-card--safe .budget-icon {
    color: var(--teal);
    background: rgb(0 107 45 / 20%);
  }
  .theme-dark .budget-card--safe .budget-card__detail {
    color: var(--teal);
  }
  .theme-dark .budget-card--safe .progress-value {
    background-color: var(--teal);
  }
  .theme-dark .budget-card--near-limit .budget-icon {
    color: #a8c7fa;
    background: rgb(168 199 250 / 20%);
  }
  .theme-dark .budget-card--near-limit .budget-card__detail {
    color: #a8c7fa;
  }
  .theme-dark .budget-card--near-limit .progress-value {
    background-color: #a8c7fa;
  }
  .theme-dark .budget-card--low {
    border-color: rgb(147 0 10 / 50%);
    background: #1e1e1e;
  }
  .theme-dark .budget-card--low .budget-icon {
    color: #ffb4ab;
    background: rgb(147 0 10 / 20%);
  }
  .theme-dark .progress-track {
    background: #333333;
  }
  .theme-dark .weekly-summary {
    border-color: color-mix(in srgb, var(--teal) 20%, transparent);
    background: rgb(0 107 45 / 10%);
  }
  .theme-dark .weekly-summary__icon,
  .theme-dark .weekly-summary strong {
    color: var(--teal);
  }
  .theme-dark .bill-icon {
    color: #cac4d0;
    background: #1a1a1a;
  }
  .theme-dark .savings-progress {
    background: #333333;
    border-radius: 999px;
  }
  .theme-dark .savings-progress__track {
    stroke: #49454f;
  }
  .theme-dark .savings-progress__value {
    stroke: var(--teal);
  }
  .theme-dark .desktop-add-note {
    color: #fff;
    background: #0d9488;
  }
  .theme-dark .desktop-add-note:hover {
    background: #14b8a6;
  }
}
</style>
