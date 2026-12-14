<script setup lang="ts">

import { formatRupiah } from '~/utils/currency'
import type { GoalDraft, summarizeSavings } from '~/utils/savings'
const { t } = useAppLanguage()


type Goal = ReturnType<typeof summarizeSavings>['goals'][number]
type TargetSuggestion = Pick<GoalDraft, 'name' | 'icon'>

defineProps<{ goal?: Goal }>()
const emit = defineEmits<{ create: [suggestion?: TargetSuggestion]; deposit: []; details: [] }>()
const suggestions: TargetSuggestion[] = [
  { name: 'Dana Darurat', icon: 'shield' },
  { name: 'Liburan', icon: 'flight' },
  { name: 'Pendidikan', icon: 'school' },
]
</script>

<template>
  <section class="savings-focus" aria-labelledby="savings-focus-title">
    <div class="focus-copy">
      <p v-if="goal" class="focus-kicker">{{ goal.complete ? t('Target tercapai') : t('Target pilihan') }}</p>
      <h3 id="savings-focus-title">{{ goal?.name ?? t('Mulai dari satu tujuan') }}</h3>
      <template v-if="goal">
        <p class="focus-description">{{ goal.complete ? t('Dana untuk tujuan ini sudah terkumpul.') : t('Sisa ') + formatRupiah(goal.remaining) + t(' menuju targetmu.') }}</p>
        <div class="focus-progress">
          <div class="progress-copy">
            <span><strong>{{ formatRupiah(goal.balance) }}</strong> {{ t("dari") }} {{ formatRupiah(goal.target) }}</span>
            <strong>{{ goal.progress }}%</strong>
          </div>
          <progress :value="goal.progress" max="100" :aria-label="t('Progres target pilihan ') + goal.name">{{ goal.progress }}%</progress>
        </div>
        <div class="focus-actions">
          <button v-if="goal.complete" class="focus-primary" type="button" @click="emit('create')">{{ t("Mulai target baru") }}</button>
          <button v-else class="focus-primary" type="button" @click="emit('deposit')">{{ t("Tambah Tabungan") }}</button>
          <button class="focus-outline" type="button" @click="emit('details')">{{ t("Lihat detail target") }}</button>
        </div>
        <p v-if="!goal.complete && !goal.overdue && goal.monthly !== null" class="focus-hint">
          {{ t("Perkiraan setoran per bulan") }} {{ formatRupiah(goal.monthly) }}.
        </p>
      </template>
      <template v-else>
        <p class="focus-description">{{ t("Pilih contoh untuk mengisi nama target atau buat tujuanmu sendiri.") }}</p>
        <div class="focus-actions">
          <button v-for="suggestion in suggestions" :key="suggestion.name" class="focus-outline" type="button" @click="emit('create', { ...suggestion, name: t(suggestion.name) })">
            <span class="material-symbols-outlined" aria-hidden="true">{{ suggestion.icon }}</span>
            {{ t(suggestion.name) }}
          </button>
        </div>
      </template>
    </div>
    <div class="hero-art" aria-hidden="true">
      <span class="orbit" /><span class="spark spark-left">✦</span><span class="spark spark-right">✦</span>
      <div class="pig">
        <i class="slot" /><i class="eyes" /><i class="snout" />
        <i class="foot foot-left" /><i class="foot foot-right" />
      </div>
      <span class="coin">{{ t("Rp") }}</span>
    </div>
  </section>
</template>

<style scoped>
.savings-focus {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(12rem, 32%);
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: clamp(1.2rem, 3.5vw, 2.25rem);
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 1.35rem;
  color: #fff;
  background: linear-gradient(114deg, #5732a4, #7046bb 72%, #9270d6);
  box-shadow: 0 14px 30px rgb(80 45 149 / 20%), inset 0 1px 1px rgb(255 255 255 / 32%);
}
:global(html.theme-dark) .savings-focus { background: linear-gradient(114deg, #3b2869, #604392 57%, #805fba); }
.focus-copy { z-index: 1; min-width: 0; }
.focus-copy h3 { margin: .25rem 0 0; font-size: clamp(1.35rem, 3.4vw, 2.25rem); line-height: 1.15; letter-spacing: -.035em; overflow-wrap: anywhere; }
.focus-copy p { margin: 0; line-height: 1.55; }
.focus-kicker { font-size: .78rem; font-weight: 800; }
.focus-copy .focus-description { margin-top: .5rem; font-size: .9rem; }
.focus-progress { max-width: 27rem; margin-top: .9rem; }
.progress-copy { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .25rem .65rem; font-size: .84rem; }
progress { display: block; width: 100%; height: .55rem; margin-top: .5rem; overflow: hidden; border: 0; border-radius: 1rem; color: #fff; background: #ffffff38; }
progress::-webkit-progress-bar { background: #ffffff38; }
progress::-webkit-progress-value { border-radius: 1rem; background: linear-gradient(90deg, #e2caff, #fff); }
progress::-moz-progress-bar { border-radius: 1rem; background: linear-gradient(90deg, #e2caff, #fff); }
.focus-actions { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: 1rem; }
.focus-actions button { display: inline-flex; align-items: center; gap: .3rem; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid #ffffff7f; border-radius: .7rem; font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; }
.focus-actions button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.focus-actions .material-symbols-outlined { font-size: 1rem; }
.focus-primary { color: #5930a6; background: #faf6ff; box-shadow: 0 6px 14px rgb(34 12 76 / 22%); }
.focus-primary:hover { background: #eee3ff; }
.focus-outline { color: #fff; background: rgb(33 15 76 / 21%); }
.focus-outline:hover { background: rgb(33 15 76 / 38%); }
.focus-copy .focus-hint { margin-top: .65rem; font-size: .77rem; }
.hero-art { position: relative; align-self: stretch; pointer-events: none; }
.orbit { position: absolute; left: 50%; top: 52%; width: 13rem; aspect-ratio: 1; transform: translate(-50%, -50%); border: 1px solid #ffffff45; border-radius: 50%; background: radial-gradient(ellipse, #fff3, transparent 66%); box-shadow: 0 0 0 1.15rem #ffffff0d, 0 0 0 2.3rem #ffffff09; }
.pig { position: absolute; left: 47%; top: 57%; width: 9.1rem; height: 7.65rem; transform: translate(-50%, -50%) rotate(-7deg); border: 1px solid #ffffffa5; border-radius: 48% 49% 44% 45%; background: linear-gradient(145deg, #fff0ef, #f0b4c0 55%, #ca7896); box-shadow: inset .45rem .55rem 1rem #fff8, inset -.55rem -.65rem 1rem #8b365936, 0 1.2rem 1.9rem #22113e61; }
.pig::before, .pig::after { content: ""; position: absolute; top: -1.05rem; width: 2.05rem; height: 2.45rem; border: 1px solid #ffffffa0; border-radius: 74% 38% 55% 46%; background: linear-gradient(145deg, #fff0ee, #e8a1b2 73%); box-shadow: inset .25rem .2rem .4rem #fff9, 0 .2rem .4rem #5f274b29; }
.pig::before { left: 1rem; transform: rotate(-18deg); }
.pig::after { right: 1rem; transform: scaleX(-1) rotate(-20deg); }
.slot { position: absolute; top: 1.1rem; left: 3.25rem; width: 2.65rem; height: .28rem; border-radius: 1rem; background: #a96a80; box-shadow: 0 .08rem .09rem #fff8, inset 0 .1rem .12rem #734254; }
.eyes { position: absolute; top: 2.6rem; left: 2.17rem; width: .62rem; height: .84rem; border-radius: 50%; background: #4e3445; box-shadow: 3.95rem 0 #4e3445; }
.snout { position: absolute; left: 3rem; top: 4.08rem; width: 3.3rem; height: 2.05rem; border: 1px solid #ffebef; border-radius: 50%; background: linear-gradient(145deg, #f5bdc9, #db829c); box-shadow: inset .18rem .23rem .42rem #fff8, 0 .28rem .4rem #a34c713a; }
.snout::before { content: ""; position: absolute; left: .85rem; top: .64rem; width: .34rem; height: .62rem; border-radius: 80%; background: #9e526c; box-shadow: 1.08rem 0 #9e526c; }
.foot { position: absolute; bottom: -.4rem; width: 2.02rem; height: 1.07rem; border-radius: 50%; background: linear-gradient(145deg, #f5bdcb, #d7809e); box-shadow: inset .15rem .19rem .25rem #fff7, 0 .3rem .45rem #50264340; }
.foot-left { left: 1.24rem; } .foot-right { right: 1.18rem; }
.coin { position: absolute; top: 10%; right: 14%; display: grid; place-items: center; width: 3.05rem; aspect-ratio: 1; transform: rotate(15deg); border: 1px solid #fff5b5; border-radius: 50%; color: #764b1c; background: linear-gradient(145deg, #fff9c7, #f4ca6e 60%, #d8973b); box-shadow: inset .27rem .28rem .5rem #fff9, inset -.18rem -.2rem .3rem #9d621f49, 0 .55rem .7rem #23133d44; font-size: .93rem; font-weight: 900; }
.spark { position: absolute; color: #fff2bb; text-shadow: 0 3px 9px #52397883; }
.spark-left { top: 28%; left: 4%; font-size: 1.5rem; }
.spark-right { top: 63%; right: 8%; font-size: .95rem; }

@media (max-width: 640px) {
  .savings-focus { grid-template-columns: minmax(0, 1fr); }
  .hero-art { position: absolute; top: .5rem; right: .6rem; width: 15rem; height: 12rem; transform: scale(.4); transform-origin: top right; }
  .focus-kicker, .focus-copy h3, .focus-copy .focus-description { padding-right: 5rem; }
  .focus-progress { margin-top: max(.9rem, 4.25rem - 2.25em); }
}

@media (max-width: 360px) {
  .hero-art { transform: scale(.32); }
  .focus-kicker, .focus-copy h3, .focus-copy .focus-description { padding-right: 3.8rem; }
}
</style>
