export default defineNuxtPlugin(nuxtApp => {
  const cloud = useCloudFinance()
  const user = useSupabaseUser()
  cloud.online.value = navigator.onLine
  const forceRefresh = () => { if (document.visibilityState === 'visible') void cloud.refresh() }
  const refresh = () => {
    const inHistory = nuxtApp.$router.currentRoute.value.path.replace(/\/$/, '') === '/riwayat'
    if (inHistory && cloud.online.value) {
      const elapsed = Date.now() - cloud.lastSyncedAt.value
      if (cloud.loading.value || (cloud.ready.value && !cloud.error.value && !cloud.readOnlyOffline.value && elapsed >= 0 && elapsed < 30_000)) return
    }
    forceRefresh()
  }
  const connection = () => { cloud.online.value = navigator.onLine; forceRefresh() }
  const stop = watch(() => user.value?.sub, () => { cloud.clear(); forceRefresh() }, { immediate: true })
  const removeRouteHook = nuxtApp.$router.afterEach(refresh)
  window.addEventListener('online', connection)
  window.addEventListener('offline', connection)
  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', refresh)
  nuxtApp.vueApp.onUnmount(() => {
    stop(); removeRouteHook()
    window.removeEventListener('online', connection)
    window.removeEventListener('offline', connection)
    window.removeEventListener('focus', refresh)
    document.removeEventListener('visibilitychange', refresh)
  })
})
