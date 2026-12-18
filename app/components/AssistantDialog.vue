<script setup lang="ts">
import type { AssistantAction, AssistantAnswer } from '../../shared/types/assistant'
import BaseModal from './BaseModal.vue'
import FormModalHeader from './FormModalHeader.vue'
import AssistantTelegram from './AssistantTelegram.vue'

const { t, language } = useAppLanguage()
const assistantHeaders = useAssistantRequest()
const user = useSupabaseUser()
const modal = ref<InstanceType<typeof BaseModal> | null>(null)
const log = ref<HTMLElement | null>(null)
const showTelegram = ref(false)
const question = ref('')
const pending = ref(false)
const error = ref('')
const turns = ref<{ id: number; question: string; answer: AssistantAnswer }[]>([])
let request: AbortController | undefined
let turnId = 0

const topics = [
  { action: 'summary', label: 'Ringkasan', question: 'Berapa pengeluaran bulan ini?' },
  { action: 'compare', label: 'Perbandingan', question: 'Bandingkan pengeluaran bulan ini dan bulan lalu.' },
  { action: 'largest', label: 'Terbesar', question: 'Apa transaksi terbesar bulan ini?' },
  { action: 'search', label: 'Cari transaksi', question: 'Cari transaksi hari ini.' },
  { action: 'wallets', label: 'Saldo dompet', question: 'Berapa saldo setiap dompet?' },
  { action: 'budget', label: 'Anggaran', question: 'Berapa sisa anggaran bulan ini?' },
  { action: 'bills', label: 'Tagihan', question: 'Apa tagihan yang jatuh tempo dalam 7 hari ke depan?' },
  { action: 'savings', label: 'Target tabungan', question: 'Bagaimana progres target tabungan?' },
] satisfies { action: AssistantAction; label: string; question: string }[]

function open() {
  if (!modal.value || modal.value.open) return
  showTelegram.value = true
  modal.value.showModal()
}
function close() {
  request?.abort()
  showTelegram.value = false
  modal.value?.close()
}

watch(() => user.value?.sub, () => {
  close()
  turns.value = []
  question.value = ''
  error.value = ''
})
onBeforeUnmount(close)
defineExpose({ open })

async function ask(text = question.value, action?: AssistantAction) {
  const value = text.trim()
  if (pending.value || !value) return
  showTelegram.value = false
  if (!navigator.onLine) {
    error.value = 'Sambungkan ke internet untuk bertanya ke Asisten.'
    return
  }

  const controller = new AbortController()
  request = controller
  error.value = ''
  pending.value = true
  try {
    const headers = await assistantHeaders()
    if (controller.signal.aborted) return
    const answer = await $fetch<AssistantAnswer>('/api/assistant/ask', {
      method: 'POST',
      headers,
      body: { question: value, action, language: language.value, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    turns.value = [...turns.value.slice(-7), { id: ++turnId, question: value, answer }]
    question.value = ''
    await nextTick()
    log.value?.lastElementChild?.scrollIntoView({ block: 'nearest' })
  } catch (reason) {
    if (controller.signal.aborted) return
    const status = (reason as { statusCode?: number }).statusCode
    error.value = status === 401 ? 'Silakan masuk kembali.'
      : status === 422 ? 'Data terlalu banyak. Coba periode yang lebih pendek.'
      : 'Asisten belum bisa memuat jawaban. Coba lagi.'
  } finally { pending.value = false }
}
</script>

<template>
  <BaseModal ref="modal" class="form-editor assistant-dialog" aria-labelledby="assistant-title" aria-describedby="assistant-description">
    <FormModalHeader
      id-prefix="assistant"
      :title="t('Asisten Dompet Santai')"
      :description="t('Tanya tentang transaksi dan kondisi keuanganmu.')"
      icon="auto_awesome"
      :close-label="t('Tutup Asisten')"
      @close="close"
    />

    <div class="form-editor__fields assistant-content">
      <div class="assistant-controls">
        <span class="assistant-mode">{{ t('Baca-saja') }}</span>
        <button class="assistant-telegram-toggle" type="button" :aria-expanded="showTelegram" aria-controls="assistant-telegram-options" @click="showTelegram = !showTelegram">
          <span class="assistant-telegram-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" focusable="false">
              <path d="M21.8 3.4c.4-.2.8.2.7.7l-3.6 17c-.1.6-.8.8-1.2.5l-5.5-4.1-2.7 2.6c-.3.3-.8.1-.9-.3l.5-5.6L19 5.3c.2-.2 0-.4-.2-.2L6.5 12.9 2 11.5c-.5-.2-.5-.9 0-1.1l19.8-7Z" />
            </svg>
          </span>
          <span>Telegram</span>
          <span class="material-symbols-outlined assistant-telegram-chevron" aria-hidden="true">expand_more</span>
        </button>
      </div>
      <div id="assistant-telegram-options">
        <AssistantTelegram v-if="showTelegram" />
      </div>

      <details class="assistant-topics" :open="turns.length === 0">
        <summary>{{ t('Contoh pertanyaan') }}</summary>
        <div class="assistant-topic-grid">
          <button v-for="topic in topics" :key="topic.action" class="assistant-button" type="button" :disabled="pending" :title="t(topic.question)" @click="ask(t(topic.question), topic.action)">{{ t(topic.label) }}</button>
        </div>
      </details>

      <div ref="log" class="assistant-log" role="log" :aria-label="t('Jawaban Asisten')">
        <article v-for="turn in turns" :key="turn.id" class="assistant-turn">
          <p class="assistant-question">{{ turn.question }}</p>
          <section class="assistant-answer">
            <h3>{{ turn.answer.title }}</h3>
            <p>{{ turn.answer.detail }}</p>
            <dl v-if="turn.answer.metrics?.length" class="assistant-metrics">
              <div v-for="(metric, index) in turn.answer.metrics" :key="index"><dt>{{ metric.label }}</dt><dd>{{ metric.value }}</dd></div>
            </dl>
            <ul v-if="turn.answer.items?.length" class="assistant-evidence">
              <li v-for="(item, index) in turn.answer.items" :key="index">
                <div><strong>{{ item.label }}</strong><small v-if="item.detail">{{ item.detail }}</small></div><b>{{ item.value }}</b>
              </li>
            </ul>
            <p v-if="turn.answer.count !== undefined && turn.answer.items && turn.answer.count > turn.answer.items.length" class="assistant-count">
              {{ t('Menampilkan {shown} dari {total} hasil.', { shown: turn.answer.items.length, total: turn.answer.count }) }}
            </p>
            <NuxtLink v-if="turn.answer.source" class="assistant-source" :to="turn.answer.source.path" @click="close">{{ turn.answer.source.label }} <span aria-hidden="true">→</span></NuxtLink>
          </section>
        </article>
      </div>
      <p v-if="pending" class="assistant-status" role="status">{{ t('Membaca data keuanganmu…') }}</p>
      <p v-if="error" class="form-editor__error" role="alert">{{ t(error) }}</p>
    </div>

    <form class="form-editor__footer assistant-composer" @submit.prevent="ask()">
      <label for="assistant-question">{{ t('Pertanyaanmu') }}</label>
      <div class="assistant-input-row">
        <input id="assistant-question" v-model="question" :placeholder="t('Contoh: Berapa pengeluaran hari ini?')" maxlength="400" autocomplete="off" :disabled="pending">
        <button class="primary assistant-send" type="submit" :disabled="pending || !question.trim()">
          <span class="material-symbols-outlined" aria-hidden="true">send</span>
          <span>{{ t('Tanya') }}</span>
        </button>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
:global(body:has(.assistant-dialog[open])) { overflow: hidden; }
.assistant-content { padding-block: 1rem; }
.assistant-controls { display: flex; justify-content: space-between; align-items: center; gap: .65rem; margin-bottom: .8rem; }
.assistant-mode { color: var(--muted); font-size: .75rem; font-weight: 800; }
.assistant-telegram-toggle {
  display: inline-flex;
  align-items: center;
  gap: .45rem;
  min-height: 2.75rem;
  padding: .3rem .65rem .3rem .4rem;
  border: 1px solid color-mix(in srgb, var(--teal) 32%, var(--line));
  border-radius: 999px;
  background: linear-gradient(135deg, var(--teal-soft), var(--surface));
  color: var(--teal-dark);
  font: inherit;
  font-size: .8rem;
  font-weight: 800;
  cursor: pointer;
}
.assistant-telegram-toggle:is(:hover, [aria-expanded="true"]) { background: var(--teal-soft); border-color: var(--teal); }
.assistant-telegram-toggle:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.assistant-telegram-icon { display: grid; place-items: center; flex: none; width: 1.65rem; height: 1.65rem; border-radius: 50%; background: #1673a9; color: #fff; }
.assistant-telegram-chevron { font-size: 1.1rem; }
.assistant-telegram-toggle[aria-expanded="true"] .assistant-telegram-chevron { transform: rotate(180deg); }
.assistant-button { min-height: 2.75rem; padding: .4rem .7rem; border: 1px solid var(--line); border-radius: .65rem; background: var(--surface); color: var(--teal-dark); font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; }
.assistant-button:hover:not(:disabled) { border-color: var(--teal); background: var(--teal-soft); }
.assistant-button:disabled, .assistant-send:disabled { opacity: .55; cursor: default; }
.assistant-topics { padding: .7rem .8rem; border: 1px solid var(--line); border-radius: .85rem; background: var(--canvas); }
.assistant-topics summary { cursor: pointer; color: var(--ink); font-size: .85rem; font-weight: 850; }
.assistant-topic-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr)); gap: .45rem; margin-top: .65rem; }
.assistant-log { display: grid; gap: .8rem; }
.assistant-turn { display: grid; gap: .5rem; margin-top: .85rem; font-size: .8125rem; }
.assistant-question { justify-self: end; max-width: 90%; margin: 0; padding: .55rem .7rem; border-radius: .75rem .75rem .2rem .75rem; color: var(--teal-dark); background: var(--teal-soft); font-weight: 750; overflow-wrap: anywhere; }
.assistant-answer { min-width: 0; padding: .8rem; border: 1px solid var(--line); border-radius: .85rem; background: var(--surface); color: var(--ink); }
.assistant-answer h3 { margin: 0 0 .15rem; font-size: .95rem; }
.assistant-answer p, .assistant-status { margin: 0; color: var(--muted); line-height: 1.5; }
.assistant-count { font-size: .7rem; }
.assistant-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr)); gap: .5rem; margin: .65rem 0; }
.assistant-metrics > div { padding: .55rem; border-radius: .65rem; background: var(--teal-soft); }
.assistant-metrics dt { color: var(--muted); font-size: .7rem; }
.assistant-metrics dd { margin: .2rem 0 0; font-weight: 850; overflow-wrap: anywhere; }
.assistant-evidence { margin: .65rem 0; padding: 0; list-style: none; }
.assistant-evidence li { display: flex; align-items: center; justify-content: space-between; gap: .6rem; padding: .55rem 0; border-top: 1px solid var(--line); overflow-wrap: anywhere; }
.assistant-evidence li:last-child { padding-bottom: 0; }
.assistant-evidence small { display: block; color: var(--muted); }
.assistant-evidence b { flex: none; max-width: 50%; color: var(--teal-dark); text-align: end; }
.assistant-source { display: inline-flex; margin-top: .5rem; min-height: 2.75rem; align-items: center; gap: .35rem; color: var(--teal-dark); font-weight: 800; }
.assistant-status, .assistant-content > .form-editor__error { margin-top: .7rem; }
.assistant-status { font-size: .8rem; }
.assistant-composer { display: grid; gap: .4rem; }
.assistant-composer label { font-size: .75rem; font-weight: 800; }
.assistant-input-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .5rem; }
.assistant-input-row input { min-width: 0; width: 100%; min-height: 2.75rem; padding: .5rem .7rem; border: 1px solid var(--field-border, var(--line)); border-radius: .75rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .85rem; }
.assistant-send { display: inline-flex; align-items: center; justify-content: center; gap: .3rem; min-width: 4.5rem; border: 1px solid var(--teal); background: var(--teal); color: #fff; cursor: pointer; }
.assistant-send .material-symbols-outlined { flex: none; font-size: 1rem; }
@media (max-width: 640px) {
  .assistant-input-row input { font-size: .8125rem; }
  .assistant-topic-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
