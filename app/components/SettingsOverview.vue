<script setup lang="ts">

import { motion, useReducedMotion } from 'motion-v'
import BaseModal from './BaseModal.vue'
import PushReminderSettings from './PushReminderSettings.vue'
import ProfileAvatar from './ProfileAvatar.vue'
import SettingsFeedback from './SettingsFeedback.vue'
import { noteAccounts } from '~/utils/notes'
import { validateDocuments, type FinanceBackup } from '~/utils/backup'
import type { AppSettings, ThemePreference } from '~/utils/settings'
const { t } = useAppLanguage()
const { preference: themePreference, setPreference: setThemePreference } = useTheme()

withDefaults(defineProps<{ profileImage?: string }>(), { profileImage: '/avatar-default.svg' })
const user = useSupabaseUser()
const route = useRoute()
const sections = [
  { id: 'profil', label: 'Profil', icon: 'person' },
  { id: 'dompet', label: 'Dompet', icon: 'account_balance_wallet' },
  { id: 'tampilan', label: 'Tampilan', icon: 'palette' },
  { id: 'pengingat', label: 'Pengingat', icon: 'notifications' },
  { id: 'data', label: 'Data', icon: 'backup' },
] as const
type Section = (typeof sections)[number]['id']
const editableSections = ['dompet', 'pengingat'] as const
const themeOptions = [
  { value: 'light', label: 'Terang', icon: 'light_mode', description: 'Permukaan cerah dan aksen ungu.' },
  { value: 'dark', label: 'Gelap', icon: 'dark_mode', description: 'Permukaan gelap yang nyaman.' },
  { value: 'system', label: 'Ikuti perangkat', icon: 'devices', description: 'Menyesuaikan tema perangkatmu.' },
] as const
const activeSection = ref<Section>('profil')
const reduceMotion = useReducedMotion()
watch(() => route.hash, hash => {
  activeSection.value = sections.find(section => section.id === hash.slice(1))?.id ?? 'profil'
}, { immediate: true })
const router = useRouter()
const tabList = ref<HTMLElement | null>(null)
async function selectSection(id: Section, focus = false) {
  activeSection.value = id
  await router.replace({ hash: '#' + id, query: route.query })
  await nextTick()
  if (focus) {
    tabList.value?.querySelector<HTMLButtonElement>('#settings-tab-' + id)?.focus()
  }
  // Hash navigation targets the panel; reset after the router's scroll, before painting.
  requestAnimationFrame(() => {
    if (route.path === '/pengaturan') window.scrollTo({ top: 0, behavior: 'instant' })
  })
}
function navigateTabs(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const current = sections.findIndex(section => section.id === activeSection.value)
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1
    : (current + (event.key === 'ArrowRight' ? 1 : -1) + sections.length) % sections.length
  void selectSection(sections[index]!.id, true)
}
const emit = defineEmits<{ 'edit-profile': []; 'draft-change': [dirty: boolean] }>()
const { data, ready, error, refresh, save, backup, prepareRestore, resetFingerprint, replace } = useSettings()
const draft = ref<AppSettings>(JSON.parse(JSON.stringify(data.value)))
const initial = ref(JSON.stringify(draft.value))
const changedSections = computed(() => {
  const baseline = JSON.parse(initial.value) as AppSettings
  return editableSections.filter(section => {
    if (section === 'dompet') return JSON.stringify([draft.value.openingBalances, draft.value.activeAccounts]) !== JSON.stringify([baseline.openingBalances, baseline.activeAccounts])
    return JSON.stringify(draft.value.reminders) !== JSON.stringify(baseline.reminders)
  })
})
const dirty = computed(() => changedSections.value.length > 0)
watch(dirty, value => emit('draft-change', value), { immediate: true })
const feedback = reactive<Record<Section, { notice: string; error: string }>>({
  profil: { notice: '', error: '' }, dompet: { notice: '', error: '' },
  tampilan: { notice: '', error: '' }, pengingat: { notice: '', error: '' }, data: { notice: '', error: '' },
})
function selectTheme(value: ThemePreference) {
  feedback.tampilan.error = ''
  try { setThemePreference(value) }
  catch { feedback.tampilan.error = 'Tema belum tersimpan. Periksa penyimpanan browser.' }
}
const profileName = computed(() => {
  const name = user.value?.user_metadata?.username
  return typeof name === 'string' && name.trim() ? name.trim() : t('Profil kamu')
})
const profileBio = computed(() => {
  const bio = user.value?.user_metadata?.bio
  return typeof bio === 'string' ? bio.trim() : ''
})
const settingsForm = ref<HTMLFormElement | null>(null)
const busy = ref(false)
const hasDraft = dirty
const confirmDialog = ref<InstanceType<typeof BaseModal> | null>(null)
const confirmation = ref<'restore' | 'reset'>('reset')
const pendingBackup = shallowRef<FinanceBackup | null>(null)
const fingerprint = ref('')
const confirmText = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const fileName = ref('')
const backupSummary = computed(() => pendingBackup.value ? validateDocuments(pendingBackup.value.documents) : null)
const title = computed(() => confirmation.value === 'restore' ? 'Pulihkan backup' : 'Reset data keuangan')
function loadDraft() {
  draft.value = JSON.parse(JSON.stringify(data.value))
  initial.value = JSON.stringify(draft.value)
}
watch(data, () => { if (!dirty.value) loadDraft() }, { deep: true })
function clearFeedback() {
  for (const section of sections) feedback[section.id] = { notice: '', error: '' }
}
async function run(section: Section, action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  feedback[section] = { notice: '', error: '' }
  try { await action() }
  catch (reason) { feedback[section].error = reason instanceof Error ? reason.message : 'Perubahan belum tersimpan. Coba lagi.' }
  finally { busy.value = false }
}
async function saveSettings() {
  if (busy.value || !ready.value || !dirty.value) return
  const invalid = settingsForm.value?.querySelector<HTMLInputElement>('input:invalid')
  if (invalid) {
    const section = sections.find(item => item.id === invalid.closest('section')?.id)?.id ?? 'dompet'
    feedback[section].error = invalid.validationMessage
    await selectSection(section)
    await nextTick()
    invalid.focus()
    return
  }
  const changed = [...changedSections.value]
  const section = changed.some(id => id === activeSection.value)
    ? activeSection.value : changed[0] ?? 'dompet'
  await selectSection(section)
  return run(section, async () => {
    await save({ openingBalances: draft.value.openingBalances, activeAccounts: draft.value.activeAccounts, reminders: draft.value.reminders }, draft.value.revision)
    loadDraft()
    const messages = { dompet: 'Saldo awal dan pilihan dompet berhasil diperbarui.', pengingat: 'Pengingat berhasil diperbarui.' }
    for (const id of changed) feedback[id] = { notice: messages[id], error: '' }
  })
}
function cancelChanges() {
  loadDraft()
  clearFeedback()
}
function reloadDraft() {
  const section = activeSection.value
  return run(section, async () => {
    await refresh()
    if (error.value) throw new Error(error.value)
    loadDraft()
    clearFeedback()
    feedback[section].notice = 'Isian dimuat ulang dari data terbaru.'
  })
}
function downloadBackup() {
  return run('data', async () => {
    const exported = await backup()
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = 'dompet-santai-backup-' + exported.exportedAt.slice(0, 10) + '.json'
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
    feedback.data.notice = 'Backup dibuat. Simpan file ini di tempat pribadi; isinya mencakup catatan dan foto struk.'
  })
}
async function chooseBackup(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  await run('data', async () => {
    if (hasDraft.value) throw new Error('Simpan atau batalkan isian sebelum memulihkan backup.')
    if (file.size > 15_000_000) throw new Error('Ukuran backup maksimal 15 MB.')
    const prepared = await prepareRestore(await file.text())
    pendingBackup.value = prepared.backup; fingerprint.value = prepared.fingerprint; fileName.value = file.name
    confirmation.value = 'restore'; confirmText.value = ''
    confirmDialog.value?.showModal()
  })
  if (fileInput.value) fileInput.value.value = ''
}
function openConfirmation(kind: 'reset') {
  feedback.data = { notice: '', error: '' }
  if (hasDraft.value) { feedback.data.error = 'Simpan atau batalkan isian sebelum melanjutkan.'; return }
  try {
    if (kind === 'reset') fingerprint.value = resetFingerprint()
    confirmation.value = kind; confirmText.value = ''
    confirmDialog.value?.showModal()
  } catch (reason) { feedback.data.error = reason instanceof Error ? reason.message : 'Konfirmasi belum bisa dibuka.' }
}
function confirmAction() {
  if (confirmation.value === 'reset' && confirmText.value !== 'RESET') return
  return run('data', async () => {
    await replace(confirmation.value === 'restore' ? pendingBackup.value : null, fingerprint.value)
    loadDraft()
    feedback.data.notice = confirmation.value === 'restore' ? 'Backup berhasil dipulihkan.' : 'Data keuangan akun ini sudah direset. Saldo awal menjadi nol.'
    confirmDialog.value?.close()
    pendingBackup.value = null
  })
}
function beforeUnload(event: BeforeUnloadEvent) { if (hasDraft.value) { event.preventDefault(); event.returnValue = '' } }
onBeforeRouteLeave(() => !user.value || !hasDraft.value || window.confirm(t('Ada isian pengaturan yang belum disimpan. Tinggalkan halaman?')))
onMounted(() => window.addEventListener('beforeunload', beforeUnload))
onBeforeUnmount(() => { window.removeEventListener('beforeunload', beforeUnload); confirmDialog.value?.close() })
</script>

<template>
  <section class="settings-page">
    <header class="settings-heading">
      <div class="settings-heading__eyebrow-row"><p class="eyebrow">{{ t("Sesuai kebiasaanmu") }}</p><div class="settings-heading__date"><slot name="date" /></div></div>
      <h2>{{ t("Pengaturan") }}</h2><p>{{ t("Kelola akun, dompet, dan kenyamanan mencatat.") }}</p>
    </header>

    <nav class="settings-navigation" :aria-label="t('Bagian pengaturan')">
      <div ref="tabList" class="settings-links" role="tablist" :aria-label="t('Bagian pengaturan')" @keydown="navigateTabs">
        <button
          v-for="section in sections" :id="'settings-tab-' + section.id" :key="section.id"
          type="button" role="tab" :aria-selected="activeSection === section.id"
          :aria-controls="section.id" :tabindex="activeSection === section.id ? 0 : -1"
          @click="selectSection(section.id)"
        >
          <span class="material-symbols-outlined" aria-hidden="true">{{ section.icon }}</span>
          <span>{{ t(section.label) }}</span>
          <span v-if="changedSections.some(id => id === section.id)" class="draft-dot" :aria-label="t('Belum disimpan')"></span>
          <motion.span
            v-if="activeSection === section.id"
            class="settings-tab-indicator"
            aria-hidden="true"
            :layout-id="reduceMotion ? undefined : 'settings-active-tab'"
            :transition="{ duration: .22, ease: 'easeOut' }"
          />
        </button>
      </div>
    </nav>

    <section v-show="activeSection === 'profil'" id="profil" class="settings-card" role="tabpanel" aria-labelledby="settings-tab-profil" tabindex="0">
      <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">person</span><div><h3>{{ t("Profil dan akun") }}</h3><p>{{ t("Identitas yang menemani catatan keuanganmu.") }}</p></div></div>
      <div class="settings-profile">
        <ProfileAvatar class="settings-profile__avatar" :src="profileImage" :alt="t('Foto profil')" />
        <div><h4>{{ profileName }}</h4><p>{{ user?.email ?? '' }}</p><p v-if="profileBio">{{ profileBio }}</p></div>
      </div>
      <label>{{ t("Email") }}<input :value="user?.email ?? ''" readonly type="email"></label>
      <div class="actions"><button type="button" class="primary" :disabled="busy" @click="emit('edit-profile')"><span class="material-symbols-outlined" aria-hidden="true">edit</span>{{ t("Edit Profil") }}</button></div>
      <SettingsFeedback :notice="feedback.profil.notice" :error="feedback.profil.error || error" />
    </section>

    <form id="settings-editor" ref="settingsForm" class="settings-form" novalidate @submit.prevent="saveSettings">
      <fieldset :disabled="busy || !ready">
        <section v-show="activeSection === 'dompet'" id="dompet" class="settings-card" role="tabpanel" aria-labelledby="settings-tab-dompet" tabindex="0">
          <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">account_balance_wallet</span><div><h3>{{ t("Dompet dan saldo awal") }}</h3><p>{{ t("Atur uang yang tersedia sebelum catatan pertama.") }}</p></div></div>
          <div class="wallet-grid">
            <article v-for="wallet in noteAccounts.filter(item => item.id !== 'savings')" :key="wallet.id" class="wallet-setting">
              <div class="wallet-heading"><span class="material-symbols-outlined" aria-hidden="true">{{ wallet.icon }}</span><strong>{{ t(wallet.label) }}</strong></div>
              <label class="check toggle-setting"><span>{{ t(wallet.label) }} {{ t("aktif") }}</span><input v-model="draft.activeAccounts" type="checkbox" :value="wallet.id"></label>
              <label>{{ t("Saldo awal") }} {{ t(wallet.label) }} {{ t("(Rp)") }}<RupiahInput :model-value="draft.openingBalances[wallet.id] ?? ''" :aria-label="t('Saldo awal') + ' ' + t(wallet.label) + ' ' + t('(Rp)')" required @update:model-value="draft.openingBalances[wallet.id] = $event === '' ? NaN : Number($event)" /></label>
            </article>
          </div>
          <p class="hint">{{ t("Saldo awal menghitung ulang saldo tersedia dan tidak dicatat sebagai pemasukan. Dompet bersaldo atau terkait anggaran harus diselesaikan sebelum dinonaktifkan.") }}</p>
          <label class="check toggle-setting legacy-wallet"><span>{{ t("Tampilkan dompet Tabungan lama pada catatan") }}</span><input v-model="draft.activeAccounts" type="checkbox" value="savings"></label>
          <p class="hint">{{ t("Target tabungan dikelola melalui menu Tabungan. Dana target tetap disisihkan untuk tujuanmu.") }}</p>
          <SettingsFeedback :notice="feedback.dompet.notice" :error="feedback.dompet.error || error" />
          <button v-if="feedback.dompet.error || error" class="text-button" type="button" @click="reloadDraft">{{ t("Muat ulang isian") }}</button>
        </section>

        <section v-show="activeSection === 'pengingat'" id="pengingat" class="settings-card" role="tabpanel" aria-labelledby="settings-tab-pengingat" tabindex="0">
          <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">notifications</span><div><h3>{{ t("Pengingat") }}</h3><p>{{ t("Atur kapan aplikasi mengingatkanmu.") }}</p></div></div>
          <div class="reminder-preferences">
            <div class="reminder-preference">
              <label class="check toggle-setting"><span><strong>{{ t("Ingatkan mencatat setiap hari") }}</strong><small>{{ t("Pengingat berhenti setelah ada catatan hari ini.") }}</small></span><input v-model="draft.reminders.notes" type="checkbox"></label>
              <label class="reminder-time">{{ t("Waktu pengingat") }}<input v-model="draft.reminders.time" type="time" required :disabled="!draft.reminders.notes"></label>
            </div>
            <div class="reminder-preference">
              <label class="check toggle-setting"><span><strong>{{ t("Tampilkan pengingat menabung") }}</strong><small>{{ t("Jadwal mengikuti tanggal yang diatur pada setiap target.") }}</small></span><input v-model="draft.reminders.savings" type="checkbox"></label>
            </div>
          </div>
          <SettingsFeedback :notice="feedback.pengingat.notice" :error="feedback.pengingat.error || error" />
          <button v-if="feedback.pengingat.error || error" class="text-button" type="button" @click="reloadDraft">{{ t("Muat ulang isian") }}</button>
          <PushReminderSettings :notes-enabled="data.reminders.notes" :unsaved="dirty" />
        </section>
      </fieldset>
    </form>

    <section v-show="activeSection === 'tampilan'" id="tampilan" class="settings-card" role="tabpanel" aria-labelledby="settings-tab-tampilan" tabindex="0">
      <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">palette</span><div><h3>{{ t("Tampilan") }}</h3><p>{{ t("Pilih suasana yang nyaman untuk mencatat.") }}</p></div></div>
      <fieldset class="theme-choices">
        <legend>{{ t("Tema aplikasi") }}</legend>
        <label v-for="theme in themeOptions" :key="theme.value" class="theme-choice" :class="{ 'theme-choice--selected': themePreference === theme.value }">
          <input type="radio" name="theme" :value="theme.value" :checked="themePreference === theme.value" :aria-label="t(theme.label)" @change="selectTheme(theme.value)">
          <span class="theme-preview" :class="'theme-preview--' + theme.value" aria-hidden="true">
            <span class="preview-sidebar"></span><span class="preview-content"><span class="preview-banner"></span><span class="preview-cards"><i></i><i></i></span></span>
          </span>
          <span class="theme-choice__name"><span class="material-symbols-outlined" aria-hidden="true">{{ theme.icon }}</span><strong>{{ t(theme.label) }}</strong><span v-if="themePreference === theme.value" class="material-symbols-outlined theme-check" aria-hidden="true">check_circle</span></span>
          <span class="theme-choice__description">{{ t(theme.description) }}</span>
        </label>
      </fieldset>
      <p class="hint">{{ t("Tema langsung diterapkan dan disimpan di browser ini. Ikuti perangkat menyesuaikan tema secara otomatis.") }}</p>
      <LanguageSelect />
      <div class="preferences-facts"><span>{{ t("Mata uang") }} <strong>{{ t("Rupiah (IDR)") }}</strong></span></div>
      <SettingsFeedback :error="feedback.tampilan.error" />
    </section>

    <section v-show="activeSection === 'data'" id="data" role="tabpanel" aria-labelledby="settings-tab-data" tabindex="0">
      <article class="settings-card">
        <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">backup</span><div><h3>{{ t("Data dan penyimpanan") }}</h3><p>{{ t("Data tersimpan otomatis di akun Anda dan dapat diakses dari perangkat lain.") }}</p></div></div>
        <p class="hint">{{ t("Backup memuat catatan dan struk, anggaran, kategori, tabungan, serta pengaturan. Profil dan sesi masuk tidak disertakan.") }}</p>
        <div class="backup-options">
          <div><h4>{{ t("Cadangkan datamu") }}</h4><p class="hint">{{ t("Unduh salinan untuk disimpan di tempat pribadi.") }}</p><button type="button" class="primary" :disabled="busy || !ready" @click="downloadBackup"><span class="material-symbols-outlined" aria-hidden="true">download</span>{{ t("Unduh Backup") }}</button></div>
          <div><h4>{{ t("Pulihkan dari backup") }}</h4><p class="hint">{{ t("Pemulihan untuk akun yang sama akan mengganti data keuangan yang tersimpan.") }}</p><label class="secondary file-button"><span class="material-symbols-outlined" aria-hidden="true">upload</span>{{ t("Pilih Backup") }}<input ref="fileInput" type="file" accept=".json,application/json" :aria-label="t('Pilih file backup')" :disabled="busy || !ready" @change="chooseBackup"></label></div>
        </div>
        <SettingsFeedback :notice="feedback.data.notice" :error="feedback.data.error || error" />
      </article>
      <article class="settings-card settings-danger">
        <div class="section-heading"><span class="material-symbols-outlined" aria-hidden="true">delete_forever</span><div><h3>{{ t("Reset data keuangan") }}</h3><p>{{ t("Kosongkan data keuangan dan mulai lagi dari saldo awal nol.") }}</p></div></div>
        <p class="hint">{{ t("Unduh backup sebelum reset. Pengingat tagihan disimpan terpisah dan tidak termasuk backup, pemulihan, atau reset. Selesaikan atau hapus catatan yang menunggu sinkronisasi sebelum memulihkan atau mereset data.") }}</p>
        <button type="button" class="danger" :disabled="busy || !ready" @click="openConfirmation('reset')">{{ t("Reset Data Keuangan") }}</button>
      </article>
    </section>

    <div v-if="dirty" class="settings-save" role="region" :aria-label="t('Perubahan pengaturan')">
      <div><strong>{{ t("Ada perubahan belum disimpan") }}</strong><p>{{ sections.filter(section => changedSections.some(id => id === section.id)).map(section => t(section.label)).join(' · ') }}</p></div>
      <div class="actions">
        <button class="secondary" type="button" :disabled="busy" @click="cancelChanges">{{ t("Batalkan") }}</button>
        <button class="primary" type="submit" form="settings-editor" :disabled="busy || !ready">{{ busy ? t('Menyimpan...') : t('Simpan perubahan') }}</button>
      </div>
    </div>

    <BaseModal ref="confirmDialog" :aria-label="t(title)" class="settings-dialog">
      <h3>{{ t(title) }}</h3>
      <template v-if="confirmation === 'restore'"><p>{{ t("Ganti data keuangan akun ini dengan") }} <strong>{{ fileName }}</strong>?</p><p v-if="backupSummary">{{ backupSummary.notes.length }} {{ t("catatan ·") }} {{ backupSummary.budgets.length }} {{ t("anggaran ·") }} {{ backupSummary.savings.goals.filter(goal => !goal.deleted).length }} {{ t("target tabungan") }}</p><p>{{ t("Data yang ada akan diganti. Unduh backup saat ini sebelum melanjutkan.") }}</p></template>
      <template v-else-if="confirmation === 'reset'"><p>{{ t("Seluruh catatan, struk, anggaran, kategori tambahan, target tabungan, dan pengaturan keuangan akun ini akan dikosongkan. Akun tetap ada.") }}</p><label>{{ t("Ketik RESET untuk melanjutkan") }}<input v-model="confirmText" autocomplete="off"></label></template>
      <p v-if="feedback.data.error" class="error" role="alert">{{ t(feedback.data.error) }}</p>
      <div class="actions"><button class="secondary" :disabled="busy" @click="confirmDialog?.close()">{{ t("Batal") }}</button><button class="primary" :disabled="busy || (confirmation === 'reset' && confirmText !== 'RESET')" @click="confirmAction">{{ busy ? t('Memproses...') : confirmation === 'restore' ? t('Ya, Pulihkan Backup') : t('Ya, Reset Data') }}</button></div>
    </BaseModal>
  </section>
</template>
<style scoped>
.settings-page { min-width: 0; color: var(--ink); }
.settings-heading { margin-bottom: 1.5rem; }
.settings-heading h2 { margin: .4rem 0; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.04em; }
.settings-heading__eyebrow-row { display: flex; justify-content: space-between; align-items: center; gap: .75rem; }
.settings-heading__eyebrow-row .eyebrow { white-space: nowrap; }
.settings-heading__date { flex: none; }
.eyebrow { color: var(--teal); font-weight: 800; font-size: .75rem; }
p { line-height: 1.6; }
h4 { margin: 0 0 .35rem; font-size: .95rem; }
.settings-heading > p:last-child, .hint, .section-heading p { color: var(--muted); font-size: .84rem; }
.settings-navigation { max-width: 100%; overflow-x: auto; margin-bottom: 1.5rem; padding: .2rem; }
.settings-page .settings-links { display: flex; flex-wrap: nowrap; gap: .2rem; width: max-content; min-width: min(100%, 25rem); box-sizing: border-box; margin: 0; padding: .25rem; border: 1px solid var(--line); border-radius: 1.75rem; background: var(--surface); }
.settings-links button { position: relative; display: inline-flex; flex: 1 0 auto; align-items: center; justify-content: center; gap: .4rem; min-height: 2.65rem; padding: .5rem 1.1rem .65rem; border: 0; border-radius: 1.5rem; color: var(--muted); background: transparent; font-size: .875rem; font-weight: 700; line-height: 1.3; white-space: nowrap; }
.settings-links .material-symbols-outlined { flex: none; font-size: 1.125rem; }
.settings-links button:hover { color: var(--teal); background: var(--teal-soft); }
.settings-links button[aria-selected="true"] {
  color: var(--teal-dark);
  background: var(--teal-pale);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--teal) 30%, transparent);
}
.settings-tab-indicator {
  position: absolute;
  inset-block-end: .2rem;
  inset-inline: 22%;
  height: .15rem;
  border-radius: 999px;
  background: var(--teal);
  pointer-events: none;
}
.settings-links button:focus-visible { outline-offset: -2px; }
.draft-dot { width: .35rem; height: .35rem; flex: none; border-radius: 50%; background: var(--teal); }
.settings-page .settings-card { min-width: 0; padding: 1.5rem; margin-bottom: 1.25rem; border: 1px solid var(--line); border-radius: 1.15rem; background: var(--surface); }
[role="tabpanel"]:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.section-heading { display: flex; align-items: flex-start; gap: .8rem; margin-bottom: 1.3rem; }
.section-heading > .material-symbols-outlined { display: grid; flex: 0 0 2.5rem; width: 2.5rem; height: 2.5rem; place-items: center; padding: 0; border-radius: .7rem; color: var(--teal); background: var(--teal-soft); font-size: 1.125rem; }
.section-heading > div { min-width: 0; }
.section-heading h3 { margin: .1rem 0; font-size: 1.1rem; }
.section-heading p { margin: .3rem 0 0; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend { padding: 0; font-size: .875rem; font-weight: 750; }
label { display: grid; gap: .5rem; margin-bottom: 1rem; font-weight: 700; font-size: .84rem; }
input, select, button { font: inherit; }
input, select { box-sizing: border-box; width: 100%; min-width: 0; min-height: 2.8rem; padding: .65rem .8rem; border: 1px solid var(--line); border-radius: .6rem; color: var(--ink); background: var(--canvas); }
input[readonly] { color: var(--muted); }
button, .file-button { cursor: pointer; }
button:disabled, fieldset:disabled { opacity: .6; }
button:disabled { cursor: not-allowed; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.settings-profile { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
.settings-profile__avatar { width: 4rem; height: 4rem; flex: none; border: 1px solid var(--line); border-radius: 50%; object-fit: cover; }
.settings-profile > div { min-width: 0; overflow-wrap: anywhere; }
.settings-profile h4 { font-size: 1.1rem; }
.settings-profile p { margin: .25rem 0; color: var(--muted); font-size: .875rem; }
#profil input[type="email"] { color: var(--teal); background: color-mix(in srgb, var(--teal) 5%, var(--surface)); }
.wallet-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.wallet-setting { min-width: 0; padding: 1rem; border: 1px solid var(--line); border-radius: .9rem; }
.wallet-heading { display: flex; align-items: center; gap: .5rem; margin-bottom: .85rem; font-size: .95rem; }
.wallet-heading .material-symbols-outlined { color: var(--teal); font-size: 1.25rem; }
.wallet-setting label:last-child { margin-bottom: 0; }
.check.toggle-setting { display: flex; align-items: center; justify-content: space-between; gap: 1rem; line-height: 1.5; cursor: pointer; }
.toggle-setting > span { min-width: 0; }
.toggle-setting small { display: block; margin-top: .25rem; color: var(--muted); font-size: .79rem; font-weight: 400; }
.check.toggle-setting input {
  position: relative; appearance: none; width: 2.6rem; height: 1.5rem; min-height: 1.5rem; flex: 0 0 2.6rem; padding: 0;
  border: 1px solid var(--muted); border-radius: 1rem; background: var(--line); cursor: pointer;
}
.check.toggle-setting input::before { content: ''; position: absolute; top: .15rem; left: .15rem; width: 1.05rem; height: 1.05rem; border-radius: 50%; background: var(--muted); }
.check.toggle-setting input:checked { background: var(--teal); border-color: var(--teal); }
.check.toggle-setting input:checked::before { left: auto; right: .15rem; background: var(--surface); }
.check.toggle-setting input:disabled { cursor: not-allowed; }
.legacy-wallet { padding-top: 1rem; border-top: 1px solid var(--line); }
.theme-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .9rem; }
.theme-choices legend { margin-bottom: .75rem; }
.theme-choice { position: relative; min-width: 0; padding: .7rem; margin: 0; border: 1px solid var(--line); border-radius: .9rem; cursor: pointer; }
.theme-choice:has(input:focus-visible) { outline: 2px solid var(--teal); outline-offset: 3px; }
.theme-choice input { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; min-height: 0; padding: 0; margin: 0; opacity: 0; cursor: pointer; }
.theme-choice--selected { border-color: var(--teal); background: var(--teal-soft); box-shadow: 0 0 0 1px var(--teal); }
.theme-preview { display: flex; gap: .45rem; height: 6.5rem; padding: .6rem; overflow: hidden; border: 1px solid #e0d5ef; border-radius: .6rem; background: #f8f6fc; }
.preview-sidebar { width: 18%; border-radius: .3rem; background: #ece3f9; }
.preview-content { display: flex; flex: 1; flex-direction: column; gap: .5rem; }
.preview-banner { height: 40%; border-radius: .3rem; background: linear-gradient(110deg, #734ac2, #af91e7); }
.preview-cards { display: flex; flex: 1; gap: .4rem; }
.preview-cards i { flex: 1; border: 1px solid #e0d5ef; border-radius: .25rem; background: #fff; }
.theme-preview--dark { border-color: #514261; background: #18151f; }
.theme-preview--dark .preview-sidebar { background: #332744; }
.theme-preview--dark .preview-cards i { background: #292235; border-color: #514261; }
.theme-preview--system { background: linear-gradient(90deg, #f8f6fc 50%, #18151f 50%); }
.theme-preview--system .preview-sidebar { background: #e7d9f9; }
.theme-preview--system .preview-cards i:last-child { background: #292235; border-color: #514261; }
.theme-choice__name { display: flex; align-items: center; gap: .35rem; margin-top: .3rem; font-size: .85rem; }
.theme-choice__name .material-symbols-outlined { font-size: 1.1rem; color: var(--teal); }
.theme-check { margin-left: auto; }
.theme-choice__description { color: var(--muted); font-size: .77rem; font-weight: 400; line-height: 1.45; }
.preferences-facts { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; color: var(--muted); font-size: .82rem; }
.preferences-facts strong { margin-left: .3rem; color: var(--ink); }
.reminder-preferences { display: grid; gap: .8rem; }
.reminder-preference { padding: 1rem; border: 1px solid var(--line); border-radius: .9rem; }
.reminder-preference .toggle-setting { margin: 0; }
.reminder-time { max-width: 14rem; margin: 1rem 0 0; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin-top: 1rem; }
.primary, .secondary, .danger { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 2.75rem; padding: .65rem 1rem; box-sizing: border-box; border-radius: .65rem; font-size: .82rem; font-weight: 800; }
.primary .material-symbols-outlined, .file-button .material-symbols-outlined { font-size: 1.1rem; }
.primary { border: 1px solid var(--teal); color: white; background: var(--teal); }
.secondary { border: 1px solid var(--line); color: var(--ink); background: var(--surface); }
.danger { border: 1px solid color-mix(in srgb, var(--danger) 40%, var(--line)); color: var(--danger); background: color-mix(in srgb, var(--danger) 6%, var(--surface)); }
.backup-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; margin-top: 1rem; }
.backup-options > div { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; padding: 1rem; border: 1px solid var(--line); border-radius: .8rem; }
.backup-options .primary, .backup-options .file-button { margin-top: auto; }
.file-button { position: relative; overflow: hidden; margin-bottom: 0; }
.file-button input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.file-button:focus-within { outline: 3px solid var(--teal); outline-offset: 2px; }
.settings-page .settings-danger { border-color: color-mix(in srgb, var(--danger) 40%, var(--line)); }
.settings-page .settings-danger .section-heading > span { color: var(--danger); background: color-mix(in srgb, var(--danger) 10%, var(--surface)); }
.settings-danger .danger { margin-top: .5rem; }
.settings-save {
  position: sticky; bottom: 1rem; z-index: 5; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;
  gap: .8rem; padding: .9rem 1rem; margin-top: 1rem; border: 1px solid var(--teal); border-radius: 1rem; background: var(--surface);
  box-shadow: 0 .5rem 2rem rgb(49 28 88 / 15%);
}
.settings-save strong { font-size: .88rem; }
.settings-save p { margin: .2rem 0 0; color: var(--muted); font-size: .8rem; }
.settings-save .actions { margin: 0; }
.text-button { padding: .5rem 0; border: 0; color: var(--teal); background: transparent; font-size: .82rem; font-weight: 750; }
.error { color: var(--danger); font-size: .85rem; overflow-wrap: anywhere; }
.settings-dialog { padding: 1.5rem; overflow: auto; border: 1px solid var(--line); border-radius: 1rem; color: var(--ink); background: var(--surface); }
.settings-dialog::backdrop { background: rgb(0 0 0 / 55%); }
.settings-dialog p { font-size: .85rem; overflow-wrap: anywhere; }
.settings-dialog h3 { margin-top: 0; }
@media (max-width: 700px) {
  .settings-heading__eyebrow-row { gap: .35rem; }
  .settings-heading__eyebrow-row .eyebrow { font-size: .58rem; letter-spacing: 0; }
  .wallet-grid, .backup-options { grid-template-columns: minmax(0, 1fr); }
  .settings-page .settings-card { padding: 1rem; }
  .theme-choices { grid-template-columns: minmax(0, 1fr); }
  .theme-choice { grid-template-columns: 6rem minmax(0, 1fr); gap: .35rem .7rem; align-items: center; }
  .theme-preview { grid-row: 1 / 3; height: 4.5rem; padding: .4rem; }
  .theme-choice__name { margin-top: 0; }
  .theme-choice__description { grid-column: 2; }
  .settings-save { bottom: calc(5.25rem + env(safe-area-inset-bottom)); }
  .settings-save .actions { width: 100%; }
  .settings-save .actions button { flex: 1; }
  input, select { font-size: 1rem; }
}
@media (max-width: 640px) {
  .settings-page {
    --settings-copy-size: .75rem;
    --settings-label-size: .8125rem;
    --settings-subtitle-size: .875rem;
  }
  .settings-navigation { margin-bottom: 1rem; }
  .settings-page .settings-links {
    display: grid;
    width: 100%;
    min-width: 18.75rem;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: .125rem;
    border-radius: .95rem;
  }
  .settings-links button {
    flex-direction: column;
    gap: .2rem;
    min-height: 3rem;
    padding: .3rem .15rem .5rem;
    border-radius: .7rem;
    font-size: var(--settings-copy-size);
  }
  .settings-links .material-symbols-outlined { font-size: 1rem; }
  .settings-links .draft-dot { position: absolute; inset-block-start: .35rem; inset-inline-end: .4rem; }
  .settings-page .section-heading { align-items: center; gap: .65rem; margin-bottom: 1rem; }
  .section-heading h3, .settings-dialog h3 { font-size: 1rem; }
  .settings-card h4, .settings-profile h4, .wallet-heading, .settings-save strong {
    font-size: var(--settings-subtitle-size);
  }
  :is(.settings-heading > p:last-child, .settings-card .hint, .section-heading p, .settings-profile p,
      .toggle-setting small, .theme-choice__description, .preferences-facts, .settings-save p, .settings-dialog p) {
    font-size: var(--settings-copy-size);
  }
  .settings-card :deep(.rupiah-error) { font-size: var(--settings-copy-size); }
  :is(.settings-card, .settings-save, .settings-dialog) :is(label, legend, .primary, .secondary, .danger, .text-button, .theme-choice__name) {
    font-size: var(--settings-label-size);
  }
  .settings-card .text-button, .check.toggle-setting { min-height: 2.75rem; }
  #profil input[readonly] { font-size: var(--settings-label-size); }
}
@media (forced-colors: active) {
  .check.toggle-setting input { appearance: auto; }
  .check.toggle-setting input::before { display: none; }
}
</style>

