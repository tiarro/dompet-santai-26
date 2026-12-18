<script setup lang="ts">
import type { AssistantTelegramLink } from '../../shared/types/assistant'

const { t, language } = useAppLanguage()
const assistantHeaders = useAssistantRequest()
const link = ref<AssistantTelegramLink>()
const startUrl = ref('')
const pending = ref(false)
const error = ref('')
let disposed = false

async function manage(action: 'status' | 'start' | 'confirm' | 'unlink') {
  if (pending.value || disposed) return
  pending.value = true
  error.value = ''
  try {
    const headers = await assistantHeaders()
    if (disposed) return
    if (action === 'start') {
      const result = await $fetch<{ url: string }>('/api/assistant/telegram/link', {
        method: 'POST', headers, body: { action, language: language.value, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      })
      if (disposed) return
      startUrl.value = result.url
      link.value = { status: 'awaiting' }
    } else {
      const result = action === 'confirm' && link.value?.status === 'confirm'
        ? await $fetch<AssistantTelegramLink>('/api/assistant/telegram/link', { method: 'POST', headers, body: { action, telegramId: link.value.telegramId } })
        : await $fetch<AssistantTelegramLink>('/api/assistant/telegram/link', { method: action === 'unlink' ? 'DELETE' : 'GET', headers })
      if (disposed) return
      link.value = result
      if (result.status !== 'awaiting') startUrl.value = ''
    }
  } catch (reason) {
    if (disposed) return
    const status = (reason as { statusCode?: number }).statusCode
    error.value = status === 401 ? 'Silakan masuk kembali.'
      : status === 409 ? 'Akun Telegram ini sudah terhubung.'
      : status === 410 ? 'Tautan Telegram berubah atau kedaluwarsa. Periksa sambungan.'
      : 'Sambungan Telegram belum bisa diperbarui. Coba lagi.'
  } finally { pending.value = false }
}

function refresh() { void manage('status') }
onMounted(() => {
  refresh()
  window.addEventListener('focus', refresh)
})
onBeforeUnmount(() => {
  disposed = true
  window.removeEventListener('focus', refresh)
})
</script>

<template>
  <section class="assistant-telegram" :aria-busy="pending" :aria-label="t('Sambungan Telegram')">
    <p v-if="!link && pending" role="status">{{ t('Memeriksa sambungan Telegram…') }}</p>
    <p v-if="link?.status === 'unavailable'">{{ t('Bot Telegram belum tersedia. Kamu bisa bertanya di sini.') }}</p>
    <template v-else-if="link?.status === 'linked'">
      <p class="telegram-status telegram-connected">
        <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
        <span>{{ t('Akun Telegram terhubung.') }}</span>
      </p>
      <div class="telegram-actions">
        <a v-if="link.url" class="telegram-action" :href="link.url" target="_blank" rel="noopener noreferrer">{{ t('Buka Telegram') }}</a>
        <button class="telegram-action" type="button" :disabled="pending" @click="manage('unlink')">{{ t('Putuskan sambungan') }}</button>
      </div>
    </template>
    <template v-else-if="link?.status === 'confirm'">
      <p class="telegram-status">
        <span class="material-symbols-outlined telegram-confirm-icon" aria-hidden="true">shield_lock</span>
        <span>{{ t('Hubungkan hanya jika akun Telegram ini milikmu.') }}</span>
      </p>
      <p class="telegram-status">
        <span class="material-symbols-outlined telegram-confirm-icon telegram-account-icon" aria-hidden="true">sentiment_satisfied</span>
        <span><strong>{{ link.account || t('Akun Telegram') }}</strong> · ID {{ link.telegramId }}</span>
      </p>
      <div class="telegram-actions">
        <button class="telegram-action" type="button" :disabled="pending" @click="manage('confirm')">{{ t('Konfirmasi sambungan') }}</button>
        <button class="telegram-action" type="button" :disabled="pending" @click="manage('unlink')">{{ t('Batal') }}</button>
      </div>
    </template>
    <template v-else-if="link?.status === 'awaiting'">
      <p>{{ t('Tekan Start di bot Telegram, lalu kembali untuk mengonfirmasi akun.') }}</p>
      <div class="telegram-actions">
        <a v-if="startUrl" class="telegram-action" :href="startUrl" target="_blank" rel="noopener noreferrer">{{ t('Buka Telegram') }}</a>
        <button class="telegram-action" type="button" :disabled="pending" @click="refresh">{{ t('Periksa sambungan') }}</button>
        <button v-if="!startUrl" class="telegram-action" type="button" :disabled="pending" @click="manage('start')">{{ t('Buat tautan baru') }}</button>
      </div>
    </template>
    <template v-else-if="link?.status === 'unlinked'">
      <p class="telegram-status">
        <span class="material-symbols-outlined" aria-hidden="true">link</span>
        <span>{{ t('Hubungkan akunmu untuk bertanya lewat chat pribadi dengan bot Telegram.') }}</span>
      </p>
      <button class="telegram-action" type="button" :disabled="pending" @click="manage('start')">{{ t('Buat tautan Telegram') }}</button>
    </template>
    <p v-if="error" class="telegram-error" role="alert">{{ t(error) }}</p>
    <button v-if="error && !pending" class="telegram-action" type="button" @click="refresh">{{ t('Periksa sambungan') }}</button>
  </section>
</template>

<style scoped>
.assistant-telegram { display: grid; justify-items: start; gap: .65rem; margin-bottom: 1rem; padding: .85rem; border: 1px solid var(--line); border-radius: .85rem; background: var(--canvas); color: var(--ink); font-size: .8125rem; }
.assistant-telegram p { margin: 0; }
.telegram-status { display: flex; align-items: center; gap: .4rem; }
.telegram-status .material-symbols-outlined { flex: none; color: var(--teal-dark); font-size: 1.125rem; }
.telegram-confirm-icon { display: grid; place-items: center; width: 1.65rem; height: 1.65rem; border-radius: 50%; background: var(--teal-soft); }
.telegram-account-icon { background: color-mix(in srgb, #169fdb 18%, var(--surface)); }
.telegram-connected { font-weight: 700; }
.telegram-actions { display: flex; flex-wrap: wrap; gap: .5rem; }
.telegram-action { display: inline-flex; align-items: center; min-height: 2.75rem; padding: .4rem .65rem; border: 1px solid var(--line); border-radius: .65rem; background: var(--surface); color: var(--teal-dark); font: inherit; font-weight: 800; cursor: pointer; text-decoration: none; }
.telegram-action:hover { border-color: var(--teal); }
.telegram-action:disabled { opacity: .55; cursor: default; }
.telegram-error { color: var(--danger); }
</style>
