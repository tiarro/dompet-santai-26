<script setup lang="ts">

import { formatRupiah } from '~/utils/currency'
const { t, locale } = useAppLanguage()


defineProps<{ label: string; amount: number; count: number }>()
const emit = defineEmits<{ download: [] }>()
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
</script>

<template>
  <section class="history-banner" aria-labelledby="history-banner-title">
    <div class="banner-copy">
      <h3 id="history-banner-title">{{ label }}</h3>
      <p class="banner-amount"><span class="sr-only">{{ t("Total nominal") }} </span>{{ formatRupiah(amount) }}</p>
      <p>{{ numberFormat.format(count) }} {{ t("transaksi tercatat") }}</p>
    </div>
    <div class="banner-art" aria-hidden="true">
      <div class="clay-scene">
        <span class="clay-glow" />
        <span class="clay-star">✦</span>
        <div class="clay-pig">
          <span class="pig-slot" />
          <span class="pig-eyes"><i /><i /></span>
          <span class="pig-cheek left" />
          <span class="pig-cheek right" />
          <span class="pig-snout"><i /><i /></span>
          <span class="pig-foot left" />
          <span class="pig-foot right" />
        </div>
        <span class="clay-coin">{{ t("Rp") }}</span>
      </div>
    </div>
    <button v-if="count" class="banner-download" type="button" @click="emit('download')">
      <span class="banner-download-icon" aria-hidden="true">↓</span>
      <span>{{ t("Unduh CSV") }}</span>
    </button>
  </section>
</template>

<style scoped>
.history-banner {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 9.5rem minmax(7rem, 25%);
  align-items: center;
  min-height: 8.75rem;
  gap: .75rem;
  margin-top: 1.5rem;
  padding: .85rem clamp(.9rem, 3vw, 1.75rem);
  overflow: hidden;
  isolation: isolate;
  border: 1px solid rgb(255 255 255 / 30%);
  border-radius: 1.35rem;
  color: #fff;
  background: linear-gradient(115deg, #6e47b9, #8564d0 51%, #b59de9);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 38%), 0 .55rem 1.25rem rgb(96 62 157 / 16%);
}
.history-banner::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  right: 7%;
  width: 13.5rem;
  aspect-ratio: 1;
  transform: translateY(-50%);
  border: 1px solid rgb(255 255 255 / 20%);
  border-radius: 50%;
}
:global(html.theme-dark) .history-banner { background: linear-gradient(115deg, #4b307c, #694ba3 51%, #8b6cc7); }
.banner-copy { min-width: 0; overflow-wrap: anywhere; }
.banner-copy h3, .banner-copy p { margin: 0; }
.banner-copy h3, .banner-copy p:last-child { font-size: .8rem; }
.banner-copy .banner-amount { margin-block: .3rem; font-size: clamp(1.45rem, 3vw, 2rem); font-weight: 850; line-height: 1.2; letter-spacing: -.03em; }
.banner-art { position: relative; align-self: stretch; pointer-events: none; }
.clay-scene { position: absolute; bottom: -1.625rem; left: 50%; width: 152px; height: 132px; transform: translateX(-50%); }
.banner-download { display: inline-flex; align-items: center; justify-content: center; justify-self: end; gap: .4rem; min-height: 2.75rem; padding: .6rem 1rem; border: 1px solid #fff; border-radius: .8rem; background: #faf7ff; color: #6036ad; font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; box-shadow: 0 .45rem .9rem rgb(56 26 102 / 16%); }
.banner-download-icon { position: relative; flex: none; width: 1rem; height: 1rem; font-size: .95rem; line-height: .8rem; text-align: center; }
.banner-download-icon::after { content: ''; position: absolute; inset: auto 0 0; height: .25rem; border: 1px solid currentColor; border-top: 0; border-radius: 0 0 .15rem .15rem; }
.banner-download:hover { background: #eee6ff; }
.banner-download:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* Celengan dan koin dari rancangan Gradient. */
.clay-glow { position: absolute; left: 12px; top: 22px; width: 134px; height: 122px; border-radius: 50%; background: radial-gradient(ellipse,#ffffff5c 0,#ffffff20 42%,transparent 72%); filter: blur(2px); }
.clay-pig { position: absolute; left: 28px; top: 42px; width: 98px; height: 86px; border: 1px solid #ffffffa1; border-radius: 45% 48% 43% 44%; background: linear-gradient(145deg,#fff4f3 0%,#f5c1c3 38%,#dc8e9e 100%); box-shadow: inset 7px 7px 12px #fff9, inset -8px -10px 13px #ae5e722b, 0 13px 15px #35264b38; transform: rotate(-7deg); }
.clay-pig::before,.clay-pig::after { content:""; position:absolute; top:-15px; width:27px; height:32px; border:1px solid #ffffff99; border-radius:70% 35% 48% 36%; background:linear-gradient(145deg,#fff0ef,#eaa7b1 76%); box-shadow:inset 4px 4px 7px #fff9, 2px 4px 5px #9e596328; }
.clay-pig::before { left:10px; transform:rotate(-20deg); }
.clay-pig::after { right:9px; transform:rotate(27deg) scaleX(-1); }
.pig-eyes { position:absolute; z-index:2; top:28px; left:24px; display:flex; gap:22px; }
.pig-eyes i { width:7px; height:9px; border-radius:50%; background:linear-gradient(135deg,#55404e,#211b2a); box-shadow:1px 1px 1px #fff8; }
.pig-snout { position:absolute; z-index:2; top:43px; left:36px; display:flex; align-items:center; justify-content:center; gap:9px; width:31px; height:21px; border:1px solid #fff9; border-radius:50%; background:linear-gradient(145deg,#f7bdc5,#df8495); box-shadow:inset 2px 3px 5px #fff9,0 3px 4px #9e596328; }
.pig-snout i { width:4px; height:7px; border-radius:50%; background:#a75068; }
.pig-cheek { position:absolute; top:45px; width:12px; height:7px; border-radius:50%; background:#f08c9a80; filter:blur(2px); }
.pig-cheek.left { left:13px; } .pig-cheek.right { right:13px; }
.pig-slot { position:absolute; top:12px; left:35px; width:28px; height:5px; border-radius:9px; background:#bd7b8c; box-shadow:inset 0 2px 3px #713f555c,0 1px 0 #fff8; }
.pig-foot { position:absolute; bottom:-7px; width:24px; height:18px; border-radius:40% 40% 50% 50%; background:linear-gradient(145deg,#f5bdc0,#cf7c8d); box-shadow:inset 3px 3px 5px #fff8,0 5px 5px #35264b25; }
.pig-foot.left { left:15px; } .pig-foot.right { right:12px; }
.clay-coin { position:absolute; z-index:3; right:4px; top:23px; display:grid; place-items:center; width:36px; height:36px; border:1px solid #fffbd0; border-radius:50%; color:#9d6b29; background:linear-gradient(145deg,#fff6bb,#f3c768 70%,#d99d3e); box-shadow:inset 4px 4px 6px #fff9, inset -3px -4px 6px #ac711b38,0 7px 10px #38294d30; font-size:12px; font-weight:900; transform:rotate(13deg); }
.clay-star { position:absolute; z-index:2; left:11px; top:28px; color:#fff8ce; text-shadow:0 3px 7px #4a367660; font-size:23px; }

@media (max-width: 640px) {
  .history-banner {
    grid-template-columns: minmax(0, 1fr) minmax(4.25rem, 28%);
    grid-template-rows: auto auto;
    gap: .55rem;
    padding-block: 1rem;
  }
  .banner-copy { grid-column: 1; grid-row: 1; }
  .banner-art { grid-column: 2; grid-row: 1 / 3; }
  .clay-scene { left: auto; right: -.4rem; bottom: -1.35rem; transform: scale(.66); transform-origin: bottom right; }
  .banner-download { grid-column: 1; grid-row: 2; justify-self: start; }
}
</style>
