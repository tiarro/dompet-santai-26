<script setup lang="ts">
import '~/assets/css/light-theme.css'
import '~/assets/css/layout-spacing.css'
import '~/assets/css/gradient-theme.css'
import '~/assets/css/history-list.css'
import '~/assets/css/form-editor.css'
const { theme, observeBrowserTheme } = useTheme()
const { language } = useAppLanguage()
useHead(() => ({ htmlAttrs: { lang: language.value, class: theme.value === 'dark' ? 'theme-dark' : '', style: `color-scheme: ${theme.value}` } }))
let stopTheme: (() => void) | undefined
onMounted(() => { stopTheme = observeBrowserTheme() })
onBeforeUnmount(() => stopTheme?.())
</script>

<template>
  <main class="app-shell">
    <OnlineStatusBanner />
    <slot />
  </main>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');
html { box-sizing: border-box; background: #fafbf8; }
*, *::before, *::after { box-sizing: inherit; }
body { min-width: 0; margin: 0; background: #fafbf8; transition: background .25s ease, color .25s ease; }
html.theme-dark, html.theme-dark body { background: #121615; }
button, input, textarea, select { font: inherit; }
.app-shell { min-height: 100vh; font-family: Manrope, Inter, ui-sans-serif, system-ui, sans-serif; }
.material-symbols-outlined { display: inline-block; flex-shrink: 0; width: 1em; height: 1em; overflow: hidden; vertical-align: middle; font-family: 'Material Symbols Outlined', sans-serif; font-weight: normal; font-style: normal; line-height: 1; white-space: nowrap; letter-spacing: normal; text-transform: none; direction: ltr; -webkit-font-feature-settings: 'liga'; -webkit-font-smoothing: antialiased; font-feature-settings: 'liga'; }
</style>

