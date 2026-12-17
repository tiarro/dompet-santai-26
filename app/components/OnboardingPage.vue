<script setup lang="ts">

import { motion, useReducedMotion } from 'motion-v'
import { maxNoteAmount, noteAccounts } from '~/utils/notes'
import { parseRupiahInput } from '~/utils/rupiahInput'
const { t } = useAppLanguage()

const route = useRoute()
const activeStep = computed(() => route.query.step === '3' ? 3 : route.query.step === '2' ? 2 : 1)
const reducedMotion = useReducedMotion()
const motionReady = ref(false)
onMounted(() => { motionReady.value = true })
const allowMotion = computed(() => motionReady.value && !reducedMotion.value)
const progressTransition = computed(() => ({ duration: allowMotion.value ? .28 : 0, ease: 'easeOut' as const }))
const illustrationTransition = computed(() => ({ duration: allowMotion.value ? .46 : 0, ease: 'easeOut' as const }))
const coinTransition = computed(() => ({ ...illustrationTransition.value, delay: allowMotion.value ? .1 : 0 }))
const artworkRest = { opacity: 1, y: 0, scale: 1, rotate: 0 }
const artworkEntrance = { opacity: .82, y: 8, scale: .94 }
const artworkFrames = {
  1: { ...artworkRest, rotate: [0, -8, 6, -3, 0] },
  2: { ...artworkRest, y: [8, -4, 0] },
  3: { ...artworkRest, scale: [.94, 1.06, 1] },
}
const coinFrames = { ...artworkRest, y: [-10, 3, 0], rotate: [-12, 0] }
const backTarget = computed(() => activeStep.value === 3 ? '/onboarding?step=2' : activeStep.value === 2 ? '/onboarding' : '/login')
const backLabel = computed(() => activeStep.value > 1 ? 'Kembali ke langkah ' + (activeStep.value - 1) : 'Kembali ke halaman masuk')
useHead(() => ({ title: t(activeStep.value === 3 ? 'Dompet Santai - Onboarding Selesai' : 'Dompet Santai - Onboarding') }))
const { draft, finances, initializeDraft } = useAccountOnboarding()
const user = useSupabaseUser()
// An email confirmation returns directly to this page. Supabase resolves the
// verified identity after exchanging the code in the browser.
watch(user, (account) => {
  if (account) initializeDraft(account.sub, account.user_metadata)
}, { immediate: true })
const cloud = useCloudFinance()
const completing = ref(false)
const completionError = ref('')
async function completeOnboarding() {
  if (completing.value) return
  if (!draft.value.nickname.trim() || !goals.some(goal => goal.value === draft.value.goal)) {
    await navigateTo('/onboarding')
    attempted.value = true
    return
  }
  const balances = openingBalances.value
  if (!balances) {
    await navigateTo({ path: '/onboarding', query: { step: '2' } })
    attempted.value = true
    await focusInvalidBalance()
    return
  }
  completing.value = true
  completionError.value = ''
  try {
    await cloud.saveOnboarding({ username: draft.value.nickname.trim(), goal: draft.value.goal, payday: finances.value.payday, openingBalances: balances })
    await navigateTo('/')
  } catch (reason) {
    completionError.value = reason instanceof Error ? reason.message : 'Onboarding belum tersimpan. Coba lagi.'
  } finally {
    completing.value = false
  }
}
const attempted = ref(false)
const heading = ref<HTMLHeadingElement | null>(null)
const nicknameInput = ref<HTMLInputElement | null>(null)
const balanceSection = ref<HTMLElement | null>(null)
const goalInputs = ref<HTMLInputElement[]>([])
const goals = [
  { value: 'expenses', label: 'Mencatat Pengeluaran', icon: 'edit_note' },
  { value: 'budget', label: 'Mengatur Anggaran', icon: 'account_balance_wallet' },
  { value: 'savings', label: 'Menabung untuk Masa Depan', icon: 'savings' },
  { value: 'all', label: 'Semua di atas', icon: 'done_all' },
]
const accountTypes = noteAccounts.filter(account => account.id !== 'savings')
const activeAccounts = computed(() => ['cash', ...finances.value.accounts])
const nameError = computed(() => attempted.value && !draft.value.nickname.trim())
const goalError = computed(() => attempted.value && !draft.value.goal)
const cashBalanceMissing = computed(() => attempted.value && !finances.value.balances.cash && !finances.value.invalidBalances.cash)
const openingBalances = computed(() => {
  const balances: Record<string, number> = {}
  for (const account of activeAccounts.value) {
    const text = finances.value.balances[account] ?? ''
    const digits = !text && account !== 'cash' ? '0' : parseRupiahInput(text)
    const amount = Number(digits)
    if (finances.value.invalidBalances[account] || digits === null || !Number.isSafeInteger(amount) || amount > maxNoteAmount) return null
    balances[account] = amount
  }
  return balances
})
async function focusInvalidBalance() {
  await nextTick()
  balanceSection.value?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
}
watch(activeStep, async () => {
  attempted.value = false
  await nextTick()
  heading.value?.focus({ preventScroll: true })
})
async function continueOnboarding() {
  attempted.value = true
  if (activeStep.value === 1) {
    if (nameError.value) { nicknameInput.value?.focus(); return }
    if (goalError.value) { goalInputs.value[0]?.focus(); return }
    draft.value.nickname = draft.value.nickname.trim()
    await navigateTo({ path: '/onboarding', query: { step: '2' } })
    return
  }
  if (!openingBalances.value) { await focusInvalidBalance(); return }
  await navigateTo({ path: '/onboarding', query: { step: '3' } })
}
</script>

<template>
  <div class="onboarding-backdrop" :class="{ 'onboarding-step-two': activeStep === 2, 'onboarding-step-three': activeStep === 3 }">
    <div class="onboarding-page">
      <div class="onboarding-progress">
        <div class="step-navigation">
          <NuxtLink class="back-button" :to="backTarget" :aria-label="t(backLabel)">
            <span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></NuxtLink>
          <span class="onboarding-step-label"><BrandMark />{{ t("Langkah") }} {{ activeStep }} {{ t("dari 3") }}</span>
          <div class="onboarding-preferences"><LanguageSelect compact /><ThemeToggle /></div>
        </div>
        <div class="progress-track" role="progressbar" :aria-label="t('Progres onboarding')" :aria-valuenow="activeStep" :aria-valuemin="0" :aria-valuemax="3" :aria-valuetext="t('Langkah {step} dari 3', { step: activeStep })">
          <motion.div
            class="progress-fill"
            :initial="false"
            :animate="{ scaleX: activeStep / 3 }"
            :transition="progressTransition"
          />
        </div>
      </div>
      <header v-if="activeStep < 3" class="onboarding-header">
        <div class="onboarding-art welcome-illustration" aria-hidden="true">
          <motion.img
            :key="activeStep"
            class="onboarding-art__subject"
            :src="activeStep === 1 ? '/onboarding-art/welcome.png' : '/onboarding-art/money-bag.png'"
            alt="" width="256" height="256"
            :initial="allowMotion ? artworkEntrance : false"
            :animate="allowMotion ? artworkFrames[activeStep] : artworkRest"
            :transition="illustrationTransition"
          />
          <motion.img
            v-if="activeStep === 2"
            class="onboarding-art__coin" src="/onboarding-art/coin.png" alt="" width="256" height="256"
            :initial="allowMotion ? { opacity: .7, y: -10, rotate: -12 } : false"
            :animate="allowMotion ? coinFrames : artworkRest"
            :transition="coinTransition"
          />
        </div>
        <h1 ref="heading" tabindex="-1">{{ activeStep === 1 ? t('Halo! Mari kenalan dengan kebiasaanmu.') : t('Yuk, rapikan uang kamu pelan-pelan.') }}</h1>
        <p class="intro-copy">{{ activeStep === 1 ? t('Bantu kami menyesuaikan pengalamanmu agar pengelolaan uang jadi lebih santai.') : t('Ceritakan sedikit soal keuanganmu sekarang. Santai aja, bisa diubah nanti kok.') }}</p>
      </header>

      <form v-if="activeStep < 3" class="onboarding-form" novalidate @submit.prevent="continueOnboarding">
        <template v-if="activeStep === 1">
        <section class="question-card" aria-labelledby="nickname-heading">
          <div class="question-heading">
            <span class="question-icon material-symbols-outlined" aria-hidden="true">badge</span>
            <div>
              <h2 id="nickname-heading"><label for="onboarding-nickname">{{ t("Siapa nama panggilanmu?") }}</label></h2>
              <p id="nickname-help">{{ t("Biar kami bisa menyapamu dengan akrab.") }}</p>
            </div>
          </div>
          <input
            id="onboarding-nickname"
            ref="nicknameInput"
            v-model="draft.nickname"
            class="nickname-input"
            name="nickname"
            type="text"
            autocomplete="nickname"
            maxlength="50"
            :placeholder="t('Contoh: Budi')"
            required
            :aria-invalid="nameError"
            :aria-describedby="nameError ? 'nickname-help nickname-error' : 'nickname-help'"
          />
          <p v-if="nameError" id="nickname-error" class="field-error" role="alert">{{ t("Isi nama panggilanmu terlebih dahulu.") }}</p>
        </section>

        <section class="question-card" aria-labelledby="goal-heading">
          <div class="question-heading">
            <span class="question-icon material-symbols-outlined" aria-hidden="true">target</span>
            <div>
              <h2 id="goal-heading">{{ t("Apa tujuan utamamu?") }}</h2>
              <p id="goal-help">{{ t("Pilih alasan kamu menggunakan Dompet Santai.") }}</p>
            </div>
          </div>
          <div class="goal-options" role="radiogroup" aria-labelledby="goal-heading" :aria-describedby="goalError ? 'goal-help goal-error' : 'goal-help'" :aria-invalid="goalError" aria-required="true">
            <label v-for="goal in goals" :key="goal.value" class="goal-option">
              <input ref="goalInputs" v-model="draft.goal" class="goal-radio" type="radio" name="goal" :value="goal.value" required />
              <span class="goal-content">
                <span class="material-symbols-outlined" aria-hidden="true">{{ goal.icon }}</span>
                <span>{{ t(goal.label) }}</span>
              </span>
            </label>
          </div>
          <p v-if="goalError" id="goal-error" class="field-error" role="alert">{{ t("Pilih salah satu tujuanmu.") }}</p>
        </section>

                </template>
        <template v-else>
          <section class="question-card payday-card" aria-labelledby="payday-heading">
            <div class="question-heading">
              <span class="question-icon material-symbols-outlined" aria-hidden="true">event</span>
              <div>
                <h2 id="payday-heading"><label for="onboarding-payday">{{ t("Kapan biasanya gajian?") }}</label></h2>
                <p id="payday-help">{{ t("Biar kita bisa reset budget bulananmu di tanggal ini.") }}</p>
              </div>
            </div>
            <div class="payday-select-wrap">
              <select id="onboarding-payday" v-model="finances.payday" class="payday-select" name="payday" aria-describedby="payday-help">
                <option v-for="day in 31" :key="day" :value="String(day)">{{ t("Tanggal") }} {{ day }}</option>
                <option value="last">{{ t("Akhir Bulan") }}</option>
              </select>
              <span class="material-symbols-outlined" aria-hidden="true">expand_more</span>
            </div>
          </section>
          <section ref="balanceSection" class="question-card accounts-card" aria-labelledby="accounts-heading">
            <div class="question-heading">
              <span class="question-icon material-symbols-outlined" aria-hidden="true">account_balance_wallet</span>
              <div>
                <h2 id="accounts-heading">{{ t('Saldo awal tiap dompet') }}</h2>
                <p id="accounts-help">{{ t('Tunai wajib diisi. Bank dan E-Wallet yang kosong memakai saldo Rp0.') }}</p>
              </div>
            </div>
            <div class="wallet-balances">
              <div
                v-for="account in accountTypes" :key="account.id" class="wallet-balance-row"
                :class="{ 'wallet-balance-row--cash': account.id === 'cash', 'wallet-balance-row--inactive': !activeAccounts.includes(account.id) }"
              >
                <div class="wallet-balance-name">
                  <span class="wallet-balance-icon material-symbols-outlined" aria-hidden="true">{{ account.icon }}</span>
                  <label :for="'onboarding-balance-' + account.id">{{ t(account.label) }}</label>
                </div>
                <div class="wallet-balance-status">
                  <span v-if="account.id === 'cash'" class="wallet-required">{{ t('Wajib') }}</span>
                  <label v-else class="wallet-switch">
                    <input v-model="finances.accounts" type="checkbox" :value="account.id" :aria-label="t('Aktifkan dompet {wallet}', { wallet: t(account.label) })" />
                    <span class="wallet-switch-track" aria-hidden="true"></span>
                  </label>
                </div>
                <RupiahInput
                  class="wallet-amount"
                  :id="'onboarding-balance-' + account.id"
                  :model-value="finances.balances[account.id] ?? ''"
                  @update:model-value="finances.balances[account.id] = $event"
                  v-model:invalid="finances.invalidBalances[account.id]"
                  :aria-label="t('Saldo awal {wallet}', { wallet: t(account.label) })"
                  :aria-invalid="account.id === 'cash' && cashBalanceMissing"
                  :aria-describedby="account.id === 'cash' && cashBalanceMissing ? 'cash-balance-error' : undefined"
                  :required="account.id === 'cash'"
                  :disabled="!activeAccounts.includes(account.id)"
                />
                <p v-if="account.id === 'cash' && cashBalanceMissing" id="cash-balance-error" class="field-error" role="alert">{{ t('Masukkan saldo awal Tunai, atau isi 0 jika belum ada saldo.') }}</p>
              </div>
            </div>
          </section>
        </template>


        <footer class="onboarding-footer">
          <motion.button class="continue-button" type="submit" :while-press="allowMotion ? { scale: .98 } : undefined">
            <span>{{ t("Lanjut") }}</span>
            <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
          </motion.button>
        </footer>
      </form>
      <section v-else class="completion-content" aria-labelledby="completion-heading">
        <div class="completion-message">
          <div class="onboarding-art completion-illustration" aria-hidden="true">
            <motion.img
              class="onboarding-art__subject" src="/onboarding-art/celebration.png" alt="" width="256" height="256"
              :initial="allowMotion ? artworkEntrance : false"
              :animate="allowMotion ? artworkFrames[3] : artworkRest"
              :transition="illustrationTransition"
            />
          </div>
          <h1 id="completion-heading" ref="heading" tabindex="-1">{{ t("Semua Siap! Mari Mulai Hidup Santai.") }}</h1>
          <p class="completion-copy">
            {{ t("Terima kasih") }}<span v-if="draft.nickname.trim()">, {{ draft.nickname.trim() }}</span>{{ t(". Dompet Santai siap membantumu mengatur pengeluaran harian. Siap untuk mencatat transaksi pertamamu?") }}
          </p>
        </div>
        <footer class="completion-footer">
          <motion.button class="continue-button completion-button" type="button" :while-press="allowMotion ? { scale: .98 } : undefined" :disabled="completing" @click="completeOnboarding">
            <span>{{ t("Mulai Sekarang") }}</span>
            <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
          </motion.button>
        </footer>
        <p v-if="completionError" class="field-error" role="alert">{{ t(completionError) }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.onboarding-backdrop {
  --primary: #00685f;
  --primary-hover: #00574f;
  --on-primary: #fff;
  --ink: #191c1d;
  --muted: #3d4947;
  --canvas: #f8f9fa;
  --surface: #fff;
  --card: #f8f9fa;
  --line: #e7e8e9;
  --line-hover: #bcc9c6;
  --track: #edeeef;
  --accent-soft: #e5f3f1;
  --selected: #ecf5f3;
  --placeholder: #727d7a;
  --error: #ba1a1a;
  --shadow: 0 12px 48px rgb(25 28 29 / 6%);
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--canvas);
  color: var(--ink);
  color-scheme: light;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
html.theme-dark .onboarding-backdrop {
  --primary: #b69afa;
  --primary-hover: #d0bdff;
  --on-primary: #211832;
  --ink: #e1e4e1;
  --muted: #c0c8c4;
  --canvas: #121615;
  --surface: #1c2120;
  --card: #242b28;
  --line: #423a50;
  --line-hover: #7c6a96;
  --track: #343d38;
  --accent-soft: #1e4d47;
  --selected: #233e37;
  --placeholder: #a0ada6;
  --error: #ffb4ab;
  --shadow: 0 12px 48px rgb(0 0 0 / 20%);
  color-scheme: dark;
}
.onboarding-page {
  width: 100%;
  min-height: 100vh;
  min-height: 100dvh;
  margin-inline: auto;
  background: var(--surface);
}
.onboarding-progress { padding: 24px 20px 0; }
.step-navigation { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px; color: var(--muted); font-size: 14px; font-weight: 500; line-height: 20px; }
.onboarding-step-label { --brand-mark-size: 1.5rem; display: inline-flex; align-items: center; gap: .4rem; white-space: nowrap; }
.onboarding-preferences { display: flex; align-items: center; gap: .5rem; margin-inline-start: auto; }
@media (max-width: 420px) {
  .step-navigation { gap: 6px; }
  .onboarding-step-label { --brand-mark-size: 1.25rem; gap: .25rem; }
  .onboarding-preferences { gap: .15rem; }
}
.back-button { display: grid; flex-shrink: 0; width: 40px; height: 40px; place-items: center; border-radius: 50%; color: inherit; text-decoration: none; transition: background .2s; }
.back-button:hover { background: var(--card); }
.back-button:focus-visible, .continue-button:focus-visible { outline: 3px solid var(--primary); outline-offset: 4px; }
.progress-track { height: 8px; overflow: hidden; border-radius: 999px; background: var(--track); }
.progress-fill { width: 100%; height: 100%; border-radius: inherit; background: var(--primary); transform-origin: left center; }
.onboarding-header { min-width: 0; margin-top: 12px; padding: 24px 20px 16px; }
.onboarding-art {
  position: relative;
  display: grid;
  overflow: hidden;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 16px;
  background:
    radial-gradient(ellipse at 26% 20%, color-mix(in srgb, var(--surface) 72%, transparent), transparent 65%),
    linear-gradient(135deg, var(--teal-soft), var(--teal-pale));
  isolation: isolate;
}
.onboarding-art::before {
  position: absolute;
  z-index: -1;
  inset: 15% 27%;
  border-radius: 50%;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--primary) 22%, transparent), transparent 68%);
  content: '';
}
.onboarding-art__subject, .onboarding-art__coin {
  position: absolute;
  display: block;
  width: auto;
  object-fit: contain;
}
.onboarding-art__subject { height: 84%; max-width: 65%; filter: drop-shadow(0 8px 9px rgb(48 29 78 / 18%)); }
.onboarding-art__coin { left: 60%; bottom: 14%; height: 36%; max-width: 20%; filter: drop-shadow(0 5px 6px rgb(48 29 78 / 20%)); }
.welcome-illustration { aspect-ratio: 16 / 9; margin-bottom: 24px; }
h1 { margin: 0 0 8px; font-size: 24px; font-weight: 600; line-height: 1.34; overflow-wrap: break-word; }
.intro-copy { margin: 0; color: var(--muted); font-size: 16px; line-height: 24px; }
.onboarding-form { display: flex; min-width: 0; flex-direction: column; gap: 24px; padding: 16px 20px calc(132px + env(safe-area-inset-bottom, 0px)); }
.question-card { min-width: 0; padding: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); }
.question-heading { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; }
.question-heading > div { min-width: 0; }
.question-icon { display: grid; flex: 0 0 32px; width: 32px; height: 32px; place-items: center; border-radius: 50%; background: var(--accent-soft); color: var(--primary); font-size: 20px; }
h2 { margin: 0 0 4px; font-size: 20px; font-weight: 600; line-height: 28px; overflow-wrap: break-word; }
.question-heading p { margin: 0; color: var(--muted); font-size: 12px; line-height: 18px; }
.nickname-input { display: block; width: 100%; padding: 12px 0; border: 0; border-bottom: 2px solid var(--line); border-radius: 0; outline: none; background: transparent; color: var(--ink); font-size: 18px; line-height: 28px; transition: border-color .2s; }
.nickname-input::placeholder { color: var(--placeholder); opacity: 1; }
.nickname-input:focus { border-bottom-color: var(--primary); }
.nickname-input[aria-invalid='true'] { border-bottom-color: var(--error); }
.goal-options { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.goal-option { position: relative; min-width: 0; cursor: pointer; }
.goal-radio { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.goal-content { display: flex; align-items: center; gap: 12px; height: 100%; min-height: 60px; padding: 16px; border: 2px solid var(--line); border-radius: 8px; font-size: 14px; font-weight: 500; line-height: 20px; overflow-wrap: break-word; transition: border-color .2s, background .2s; }
.goal-content .material-symbols-outlined { flex-shrink: 0; color: var(--muted); font-size: 24px; }
.goal-option:hover .goal-content { border-color: var(--line-hover); }
.goal-radio:checked + .goal-content { border-color: var(--primary); background: var(--selected); }
.goal-radio:checked + .goal-content .material-symbols-outlined { color: var(--primary); }
.goal-radio:focus-visible + .goal-content { outline: 2px solid var(--primary); outline-offset: 3px; }
.field-error { margin: 12px 0 0; color: var(--error); font-size: 13px; line-height: 20px; }
.next-step-notice { margin: 0; padding: 16px; border: 1px solid var(--line-hover); border-radius: 12px; background: var(--selected); color: var(--muted); font-size: 14px; line-height: 22px; }
.onboarding-footer { position: fixed; z-index: 10; right: 0; bottom: 0; left: 0; width: 100%; padding: 16px 20px calc(24px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); background: var(--surface); }
.continue-button { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; min-height: 56px; padding: 12px 20px; border: 0; border-radius: 999px; background: var(--primary); color: var(--on-primary); box-shadow: 0 4px 12px rgb(0 104 95 / 15%); font-size: 14px; font-weight: 600; line-height: 20px; cursor: pointer; transition: background .15s; }
.continue-button:hover { background: var(--primary-hover); }
.nickname-input, .goal-radio { scroll-margin-block: 24px 132px; }


/* Fit the layout to the available viewport height, including mobile browser chrome. */
.onboarding-backdrop {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  padding: 0;
}
.onboarding-page {
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  height: 100%;
  min-height: 0;
}
.onboarding-progress { padding: 12px 20px 0; }
.step-navigation { margin-bottom: 8px; }
.progress-track { height: 6px; }
.onboarding-header { padding: 12px 20px 8px; }
.welcome-illustration { height: clamp(48px, 12dvh, 128px); aspect-ratio: auto; margin-bottom: 12px; }
h1 { font-size: clamp(20px, 2.8dvh, 24px); line-height: 1.25; margin-bottom: 6px; }
.intro-copy { font-size: 14px; line-height: 20px; }
.onboarding-form { min-height: 0; gap: 12px; padding: 8px 20px max(16px, env(safe-area-inset-bottom, 0px)); }
.question-card { flex-shrink: 0; padding: 12px; }
.question-heading { gap: 8px; margin-bottom: 8px; }
h2 { font-size: 16px; line-height: 22px; }
.question-heading p { font-size: 12px; line-height: 16px; }
.nickname-input { padding: 6px 0; font-size: 16px; line-height: 24px; }
.goal-options { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.goal-content { gap: 8px; min-height: 64px; padding: 10px; font-size: 13px; line-height: 18px; }
.goal-content .material-symbols-outlined { font-size: 20px; }
.field-error { margin-top: 6px; font-size: 12px; line-height: 16px; }
.next-step-notice { padding: 10px; font-size: 12px; line-height: 16px; }
.onboarding-footer { position: static; margin-top: auto; padding: 0; border: 0; background: transparent; }
.continue-button { min-height: 44px; padding: 10px 16px; }
.nickname-input, .goal-radio { scroll-margin: 0; }

@media (min-width: 600px) {
  .onboarding-backdrop { padding: clamp(12px, 2dvh, 24px) 24px; }
  .onboarding-page { width: clamp(min(100%, 46rem), 94%, 72.5rem); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow); }
  .onboarding-progress { padding: 16px 28px 0; }
  .onboarding-header { padding: 16px 28px 8px; }
  .welcome-illustration { height: clamp(56px, 15dvh, 160px); }
  h1 { font-size: 28px; }
  .onboarding-form { padding: 8px 28px 24px; gap: 16px; }
  .question-card { padding: 16px; }
  h2 { font-size: 18px; line-height: 24px; }
  .goal-content { min-height: 72px; font-size: 14px; line-height: 20px; }
  .continue-button { min-height: 48px; }
}
@media (min-width: 1024px) {
  .onboarding-backdrop { padding: clamp(16px, 3dvh, 40px) 40px; }
  .onboarding-page { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); grid-template-rows: auto minmax(0, 1fr); }
  .onboarding-progress { grid-column: 1 / -1; padding: clamp(12px, 2dvh, 24px) 32px 0; }
  .onboarding-header { display: flex; flex-direction: column; justify-content: center; min-height: 0; margin: 12px 0 24px; padding: 0 32px; border-right: 1px solid var(--line); }
  .welcome-illustration { flex: 0 1 300px; min-height: 64px; max-height: 34dvh; margin-bottom: 24px; border-radius: 20px; }
  h1 { font-size: clamp(26px, 3.5dvh, 36px); line-height: 1.25; letter-spacing: -.02em; margin-bottom: 12px; }
  .intro-copy { font-size: 16px; line-height: 26px; }
  .onboarding-form { justify-content: center; gap: clamp(12px, 2dvh, 24px); padding: 24px 32px; }
  .question-card { padding: clamp(12px, 2dvh, 20px); }
  .question-heading { margin-bottom: 12px; }
  h2 { font-size: 20px; line-height: 26px; }
  .nickname-input { padding: 10px 0; }
  .goal-content { flex-direction: column; align-items: flex-start; justify-content: center; min-height: clamp(76px, 12dvh, 112px); padding: 12px; }
  .onboarding-footer { margin-top: 0; }
  .continue-button { min-height: 48px; }
  html.theme-dark .onboarding-backdrop {
    --ink: #e1e3e4;
    --muted: #cac4d0;
    --line: #333;
    --canvas: #121212;
    --surface: #1e1e1e;
    --card: #252525;
  }
}
@media (max-height: 740px) and (max-width: 1023px) {
  .welcome-illustration { display: none; }
  .onboarding-header { padding-top: 10px; }
  .onboarding-form { gap: 8px; }
  .question-card { padding: 10px; }
  .goal-content { min-height: 60px; padding: 8px; }
}
@media (min-width: 600px) and (max-width: 1023px) and (max-height: 900px) {
  .welcome-illustration { display: none; }
  .onboarding-header { padding-top: 10px; }
  h1 { font-size: 24px; }
  .onboarding-form { gap: 10px; }
  .question-card { padding: 12px; }
  .goal-content { min-height: 60px; padding: 8px; }
}
@media (max-height: 650px) {
  .onboarding-backdrop { padding-block: 0; }
  .onboarding-progress { padding-top: 4px; }
  .onboarding-header { padding-top: 8px; padding-bottom: 4px; }
  .onboarding-form { gap: 8px; padding-top: 4px; padding-bottom: max(8px, env(safe-area-inset-bottom, 0px)); }
  .question-heading p, .intro-copy { display: none; }
  .question-heading { margin-bottom: 6px; }
  .question-icon { width: 24px; height: 24px; flex-basis: 24px; font-size: 18px; }
  h1 { font-size: 20px; line-height: 24px; }
  h2 { font-size: 16px; line-height: 22px; }
  .question-card { padding: 10px; }
  .nickname-input { padding: 4px 0; }
  .goal-content { min-height: 56px; flex-direction: row; align-items: center; justify-content: flex-start; padding: 6px 8px; }
}
@media (max-height: 500px) and (min-width: 500px) {
  .onboarding-backdrop { padding: 0 12px; }
  .onboarding-page { grid-template-rows: auto minmax(0, 1fr); }
  .onboarding-progress { grid-column: 1 / -1; padding: 4px 16px 0; }
  .step-navigation { margin-bottom: 4px; }
  .onboarding-header { display: none; }
  .onboarding-form { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); grid-template-rows: minmax(0, 1fr) auto; align-items: start; gap: 8px 12px; padding: 8px 16px; }
  .question-card { height: 100%; }
  .goal-content { min-height: 44px; font-size: 12px; line-height: 16px; }
  .goal-content .material-symbols-outlined { display: none; }
  .next-step-notice { grid-column: 1; grid-row: 2; align-self: center; margin: 0; padding: 4px 8px; font-size: 11px; line-height: 14px; }
  .onboarding-footer { grid-column: 2; grid-row: 2; align-self: end; }
  .field-error { margin-top: 2px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; }
}

/* Keep the Step 2 amount prominent without letting its placeholder dominate the form. */
.onboarding-step-two h1 { font-size: clamp(1.375rem, 1rem + 1.2vw, 2rem); line-height: 1.25; }
.onboarding-step-two h2 { font-size: clamp(1rem, .9rem + .25vw, 1.125rem); line-height: 1.35; }
.onboarding-step-two .intro-copy { font-size: .875rem; line-height: 1.55; }
.onboarding-step-two .question-heading p, .onboarding-step-two .field-error { font-size: .8125rem; line-height: 1.5; }
.payday-select-wrap { position: relative; }
.payday-select { width: 100%; min-height: 40px; padding: 6px 36px 6px 8px; appearance: none; border: 0; border-bottom: 2px solid var(--line); border-radius: 0; background: transparent; color: var(--ink); font-size: 1rem; line-height: 1.5; }
.payday-select option { background: var(--surface); color: var(--ink); }
.payday-select-wrap > .material-symbols-outlined { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); pointer-events: none; color: var(--muted); }
.payday-select:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-bottom-color: var(--primary); }
.accounts-card { container-type: inline-size; }
.onboarding-step-two .accounts-card .question-heading { margin-bottom: .75rem; }
.wallet-balances { display: grid; gap: .55rem; }
.wallet-balance-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: 'wallet status' 'amount amount';
  align-items: center;
  gap: .35rem .65rem;
  min-width: 0;
  padding: .45rem .65rem .6rem;
  border: 1px solid var(--line);
  border-radius: .85rem;
  background: var(--surface);
}
.wallet-balance-row--cash {
  border-color: color-mix(in srgb, var(--teal) 35%, var(--line));
  background: linear-gradient(110deg, var(--teal-soft), var(--surface) 68%);
}
.wallet-balance-row--inactive { background: var(--canvas); }
.wallet-balance-name {
  grid-area: wallet;
  display: flex;
  align-items: center;
  gap: .5rem;
  min-width: 0;
  font-size: .875rem;
  font-weight: 750;
  line-height: 1.3;
}
.wallet-balance-icon {
  display: grid;
  flex: 0 0 2rem;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: .55rem;
  color: var(--teal-dark);
  background: var(--teal-pale);
  font-size: 1.125rem;
}
.wallet-balance-row--inactive .wallet-balance-icon { color: var(--muted); background: var(--line); }
.wallet-balance-status { grid-area: status; display: grid; min-height: 2.75rem; place-items: center; justify-self: end; }
.wallet-required {
  padding: .2rem .5rem;
  border-radius: 999px;
  color: var(--teal-dark);
  background: var(--teal-pale);
  font-size: .75rem;
  font-weight: 750;
  white-space: nowrap;
}
.wallet-switch { position: relative; display: grid; width: 2.75rem; height: 2.75rem; place-items: center; cursor: pointer; }
.wallet-switch input { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.wallet-switch-track {
  position: relative;
  width: 2.25rem;
  height: 1.25rem;
  border: 1px solid var(--muted);
  border-radius: 999px;
  background: var(--canvas);
  transition: background .18s, border-color .18s;
}
.wallet-switch-track::before {
  position: absolute;
  inset: .1875rem auto auto .1875rem;
  width: .75rem;
  height: .75rem;
  border-radius: 50%;
  background: var(--muted);
  content: '';
  transition: transform .18s;
}
.wallet-switch input:checked + .wallet-switch-track { border-color: var(--primary); background: var(--primary); }
.wallet-switch input:checked + .wallet-switch-track::before { transform: translateX(1rem); background: #fff; }
.wallet-switch input:focus-visible + .wallet-switch-track { outline: 2px solid var(--teal); outline-offset: 3px; }
.wallet-amount { grid-area: amount; }
.wallet-amount :deep(.rupiah-entry) { border-radius: .625rem; background: var(--surface); }
.wallet-amount :deep(.rupiah-prefix) { padding-inline-end: .5rem; border-inline-end: 1px solid var(--line); font-size: .875rem; font-weight: 650; }
.wallet-amount :deep(.rupiah-entry input) { text-align: end; font-size: 1rem; font-weight: 700; }
.wallet-balance-row--inactive :deep(.rupiah-entry) { background: var(--canvas); }
.wallet-balance-row--inactive :deep(.rupiah-entry input) { color: var(--muted); cursor: not-allowed; }
.wallet-balance-row :deep(.rupiah-entry:has(input[aria-invalid='true'])) { border-color: var(--error); }
.wallet-balance-row .field-error { grid-column: 1 / -1; margin: 0; }
@container (min-width: 22rem) {
  .wallet-balance-row {
    grid-template-columns: minmax(0, 1fr) minmax(10.5rem, .95fr) 4.25rem;
    grid-template-areas: 'wallet amount status';
    padding: .5rem .65rem;
  }
  .wallet-balance-status { justify-self: stretch; }
}
.onboarding-step-two .onboarding-form { gap: 12px; }
@media (max-width: 1023px) {
  .onboarding-step-two .welcome-illustration { height: clamp(3rem, 8dvh, 5rem); }
}
@media (max-width: 1023px) and (max-height: 780px) {
  .onboarding-step-two .welcome-illustration { display: none; }
}
@media (min-width: 1024px) {
  .onboarding-step-two .onboarding-header { justify-content: center; }
  .onboarding-step-two .question-heading { margin-bottom: 8px; }
  .onboarding-step-two .continue-button { font-size: .9375rem; }
}
@media (max-height: 740px) {
  .onboarding-step-two .onboarding-form { gap: 8px; }
  .onboarding-step-two .question-card { padding: 10px; }
  .onboarding-step-two .question-heading { margin-bottom: 6px; }
}
@media (max-height: 780px) {
  .onboarding-step-two .intro-copy, .onboarding-step-two .question-heading p { display: none; }
  .onboarding-step-two .onboarding-header { padding-block: 6px 2px; }
  .onboarding-step-two .question-card { padding: 8px; }
  .onboarding-step-two .question-heading { margin-bottom: 4px; }
  .onboarding-step-two .payday-select { min-height: 32px; padding-block: 2px; }
  .onboarding-step-two .accounts-card .question-heading p { display: block; }
}
@media (max-height: 500px) and (min-width: 500px) {
  .onboarding-step-two .onboarding-form { grid-template-rows: auto auto; align-content: start; gap: 6px 12px; }
  .onboarding-step-two .payday-card { grid-column: 1; grid-row: 1; }
  .onboarding-step-two .accounts-card { grid-column: 2; grid-row: 1; }
  .onboarding-step-two .onboarding-footer { grid-column: 2; grid-row: 2; }
  .onboarding-step-two .question-icon { display: none; }
  .onboarding-step-two .question-card { padding: 6px 8px; }
  .onboarding-step-two .question-heading { margin-bottom: 2px; }
  .onboarding-step-two h2 { font-size: .875rem; }
  .onboarding-step-two .payday-select { min-height: 28px; }
}

@media (min-width: 1024px) and (min-height: 651px) and (max-height: 780px) {
  .onboarding-step-two .intro-copy { display: block; }
}

/* The final screen has a centered illustration and a persistent footer row. */
.onboarding-step-three .onboarding-page {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
}
.onboarding-step-three .onboarding-progress { grid-column: 1; }
.completion-content {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  min-height: 0;
  padding: 16px 20px max(16px, env(safe-area-inset-bottom, 0px));
  text-align: center;
}
.completion-message {
  display: flex;
  min-height: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(12px, 2dvh, 24px);
  padding-bottom: 20px;
}
.completion-illustration {
  width: min(100%, 26rem);
  height: clamp(6.5rem, 29dvh, 15rem);
  flex: 0 1 auto;
  min-height: 0;
}
.completion-message h1 {
  max-width: 28rem;
  margin: 0;
  font-size: clamp(1.375rem, 1rem + 1.2vw, 2rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -.02em;
  text-wrap: balance;
}
.completion-copy {
  max-width: 44ch;
  margin: 0;
  color: var(--muted);
  font-size: clamp(.875rem, .8rem + .23vw, 1rem);
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.completion-footer { width: min(100%, 28rem); justify-self: center; }
.completion-button {
  min-height: 52px;
  border-radius: 12px;
  font-size: clamp(.875rem, .82rem + .16vw, .9375rem);
  font-weight: 700;
  line-height: 1.35;
  text-decoration: none;
}
.completion-button .material-symbols-outlined { font-size: 1.125rem; }
.completion-content > .field-error { font-size: .8125rem; line-height: 1.5; }
@media (min-width: 600px) {
  .completion-content { padding: 24px 32px; }
  .completion-message { gap: 24px; }
}
@media (max-height: 650px) {
  .completion-content { padding-top: 8px; padding-bottom: max(8px, env(safe-area-inset-bottom, 0px)); }
  .completion-message { gap: 12px; padding-bottom: 12px; }
  .completion-message h1 { font-size: 1.375rem; }
  .completion-copy { font-size: .875rem; }
  .completion-illustration { height: min(25dvh, 10rem); width: min(100%, 18rem); }
  .completion-button { min-height: 44px; }
}
@media (max-height: 500px) and (min-width: 500px) {
  .completion-content { padding: 8px 16px; gap: 8px; }
  .completion-message { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); grid-template-rows: auto auto; align-content: center; gap: 8px 16px; padding-bottom: 0; text-align: left; }
  .completion-illustration { grid-column: 1; grid-row: 1 / 3; width: 100%; height: min(40dvh, 11rem); }
  .completion-message h1 { grid-column: 2; font-size: 1.25rem; }
  .completion-copy { grid-column: 2; font-size: .8125rem; }
}
</style>


