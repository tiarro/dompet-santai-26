export default defineNuxtPlugin(nuxtApp => {
  const { language } = useAppLanguage()
  if (!('serviceWorker' in navigator)) return
  async function syncLanguage() {
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      registration?.active?.postMessage({ type: 'APP_LANGUAGE', language: language.value })
    } catch { /* A browser without worker storage can still change the UI language. */ }
  }
  const stop = watch(language, syncLanguage, { immediate: true })
  navigator.serviceWorker.addEventListener('controllerchange', syncLanguage)
  nuxtApp.vueApp.onUnmount(() => {
    stop()
    navigator.serviceWorker.removeEventListener('controllerchange', syncLanguage)
  })
})
