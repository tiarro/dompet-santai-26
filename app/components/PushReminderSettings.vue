<script setup lang="ts">

import { useWebPush } from '~/composables/useWebPush'
const { t } = useAppLanguage()

defineProps<{ notesEnabled: boolean; unsaved: boolean }>()
const { supported, permission, enabled, busy, configured, error, notice, timezone, enable, disable, testNotification, refresh } = useWebPush()
</script>

<template>
  <div class="device-push" :aria-label="t('Notifikasi perangkat')">
    <h4>{{ t("Notifikasi perangkat") }}</h4>
    <p>{{ t("Terima pengingat mencatat saat aplikasi ditutup. Aktifkan pada setiap perangkat yang ingin menerima notifikasi.") }}</p>
    <p v-if="!supported">{{ t("Gunakan HTTPS atau localhost dengan browser yang mendukung Web Push. Di iPhone/iPad, tambahkan aplikasi ke Layar Utama lalu buka dari sana (iOS 16.4 atau lebih baru).") }}</p>
    <template v-else>
      <p v-if="!configured && !busy">{{ t("Layanan notifikasi server belum siap.") }}</p>
      <p v-if="permission === 'denied'">{{ t("Izin notifikasi diblokir. Ubah izin melalui pengaturan situs pada browser.") }}</p>
      <p v-if="timezone">{{ t("Zona waktu perangkat:") }} <strong>{{ timezone }}</strong>.</p>
      <p v-if="unsaved">{{ t("Simpan perubahan pengaturan sebelum mengaktifkan notifikasi perangkat.") }}</p>
      <p v-else-if="!notesEnabled">{{ t("Aktifkan") }} <strong>{{ t("Ingatkan mencatat setiap hari") }}</strong> {{ t("dan simpan agar pengingat terjadwal dikirim.") }}</p>
      <p v-if="enabled" class="push-active">{{ t("Notifikasi perangkat aktif.") }}</p>
      <div class="push-actions">
        <button v-if="!enabled" class="primary push-enable" type="button" :disabled="busy || !configured || unsaved || !notesEnabled || permission === 'denied'" @click="enable">
          <span class="material-symbols-outlined" aria-hidden="true">notifications_active</span>
          <span>{{ t("Aktifkan notifikasi perangkat") }}</span>
        </button>
        <template v-else>
          <button type="button" :disabled="busy" @click="testNotification">{{ t("Kirim notifikasi uji") }}</button>
          <button type="button" :disabled="busy" @click="disable">{{ t("Nonaktifkan perangkat ini") }}</button>
        </template>
        <button v-if="error" type="button" :disabled="busy" @click="refresh">{{ t("Coba lagi") }}</button>
      </div>
    </template>
    <p v-if="busy" role="status">{{ t("Memperbarui notifikasi perangkat…") }}</p>
    <p v-if="notice" role="status">{{ t(notice) }}</p>
    <p v-if="error" role="alert">{{ t(error) }}</p>
    <p>{{ t("Pengingat dikirim maksimal sekali sehari per perangkat jika catatan hari itu belum tersimpan di server. Pengiriman memerlukan koneksi internet dan dapat tertunda oleh browser atau pengaturan hemat baterai. Pengingat menabung tetap tampil di dalam aplikasi.") }}</p>
  </div>
</template>

<style scoped>
.device-push { box-sizing: border-box; margin-top: .8rem; padding: 1rem; border: 1px solid var(--line); border-radius: .9rem; }
h4 { margin: 0 0 .5rem; font-size: var(--settings-subtitle-size, .9rem); }
p { font-size: var(--settings-copy-size, .8rem); color: var(--muted); line-height: 1.7; overflow-wrap: anywhere; }
.push-active,[role=status] { color: var(--teal); }
[role=alert] { color: var(--danger); }
.push-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
button { min-height: 2.75rem; padding: .6rem .8rem; border: 1px solid var(--line); border-radius: .6rem; background: var(--surface); color: var(--ink); font: inherit; font-size: var(--settings-label-size, .8rem); cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
button:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
.push-actions .push-enable { display: inline-flex; box-sizing: border-box; align-items: center; justify-content: center; gap: .6rem; min-height: 3rem; max-width: 100%; padding: .75rem 1.1rem; border-radius: .75rem; color: #fff; font-size: var(--settings-label-size, .875rem); font-weight: 800; text-align: center; }
.push-enable > .material-symbols-outlined { flex: none; font-size: 1.25rem; }
.push-enable > span:last-child { min-width: 0; overflow-wrap: anywhere; }
:global(html.theme-dark) .device-push .push-actions .push-enable.primary:hover:not(:disabled) { color: #000; }
.push-enable:disabled { box-shadow: none; }
@media (max-width: 640px) {
  .push-actions .push-enable { width: 100%; }
}
</style>
