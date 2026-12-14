<script setup lang="ts">
const { t } = useAppLanguage()


const { theme, toggleTheme } = useTheme()
const error = ref('')
async function toggle() { try { await toggleTheme(); error.value = '' } catch { error.value = 'Tema belum tersimpan. Periksa penyimpanan browser.' } }

const label = computed(() => theme.value === 'dark' ? 'Gunakan mode terang' : 'Gunakan mode gelap')
const icon = computed(() => theme.value === 'dark' ? 'light_mode' : 'dark_mode')
</script>

<template>
  <button class="theme-toggle" :aria-label="t(label)" :title="t(label)" type="button" @click="toggle">
    <span class="theme-toggle__orb"><span class="material-symbols-outlined">{{ icon }}</span></span>
  </button>
  <span v-if="error" role="alert">{{ t(error) }}</span>
</template>

<style scoped>
.theme-toggle { display: grid; width: 2.5rem; height: 2.5rem; padding: 0; place-items: center; border: 1px solid transparent; border-radius: 999px; color: #3d4947; background: transparent; cursor: pointer; transition: background .2s ease, color .2s ease, transform .2s ease; }
.theme-toggle:hover { background: #e8efec; transform: translateY(-1px); }.theme-toggle:focus-visible { outline: 2px solid #006a61; outline-offset: 2px; }.theme-toggle__orb { display: grid; width: 1.8rem; height: 1.8rem; place-items: center; border-radius: 999px; transition: transform .3s ease, background .3s ease; }.material-symbols-outlined { font-size: 1.2rem; }
html.theme-dark .theme-toggle { color: var(--teal, #b69afa); }.theme-toggle:hover .theme-toggle__orb { background: #d6f1ea; color: #005149; }html.theme-dark .theme-toggle:hover { background: var(--teal-soft, #332744); }html.theme-dark .theme-toggle:hover .theme-toggle__orb { background: var(--teal-pale, #35294f); color: var(--teal-dark, #d0bdff); transform: rotate(20deg); }
html.theme-dark .theme-toggle:focus-visible { outline-color: var(--teal, #b69afa); }
</style>
