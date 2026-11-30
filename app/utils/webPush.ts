export const pushOwnerKey = 'dompet-santai-push-owner-v1'

export function pushApplicationKey(key: string): ArrayBuffer {
  const binary = atob(key.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binary, character => character.charCodeAt(0)).buffer
}

export async function pushRegistration(register = false): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) return
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (!register) return existing
  const script = new URL(import.meta.dev ? '/push-sw.js' : '/sw.js', location.origin).href
  const registration = await navigator.serviceWorker.register(script, { scope: '/', updateViaCache: 'none' })
  return new Promise<ServiceWorkerRegistration>((resolve, reject) => {
    const workers = new Set<ServiceWorker>()
    const cleanup = () => {
      clearTimeout(timeout)
      registration.removeEventListener('updatefound', inspect)
      for (const worker of workers) worker.removeEventListener('statechange', inspect)
    }
    const timeout = setTimeout(() => {
      cleanup()
      reject(new Error('Pembaruan notifikasi perangkat belum selesai. Muat ulang halaman lalu coba lagi.'))
    }, 15000)
    function inspect() {
      for (const worker of [registration.installing, registration.waiting, registration.active]) {
        if (worker && !workers.has(worker)) { workers.add(worker); worker.addEventListener('statechange', inspect) }
      }
      if (registration.active?.scriptURL === script && registration.active.state === 'activated'
        && !registration.installing && !registration.waiting) {
        cleanup()
        resolve(registration)
      }
    }
    registration.addEventListener('updatefound', inspect)
    inspect()
  })
}

export async function setPushOwner(registration: ServiceWorkerRegistration, owner: string) {
  const worker = registration.active
  if (!worker) throw new Error('Notifikasi belum siap. Coba lagi.')
  await new Promise<void>((resolve, reject) => {
    const channel = new MessageChannel()
    const cleanup = () => { clearTimeout(timeout); channel.port1.close() }
    const timeout = setTimeout(() => { cleanup(); reject(new Error('Komunikasi notifikasi perangkat belum siap. Muat ulang halaman lalu coba lagi.')) }, 5000)
    channel.port1.onmessage = event => {
      cleanup()
      if (event.data?.saved === true) resolve()
      else reject(new Error('Pengaturan notifikasi belum dapat disimpan di browser. Izinkan penyimpanan situs lalu coba lagi.'))
    }
    try { worker.postMessage({ type: 'PUSH_OWNER', owner }, [channel.port2]) }
    catch (reason) { cleanup(); reject(reason) }
  })
}

export async function clearDevicePush() {
  if (!localStorage.getItem(pushOwnerKey)) return
  const registration = await pushRegistration()
  if (!registration?.pushManager) { localStorage.removeItem(pushOwnerKey); return }
  await setPushOwner(registration, '')
  const subscription = await registration.pushManager.getSubscription()
  if (subscription && !await subscription.unsubscribe()) throw new Error('Notifikasi perangkat belum dapat dinonaktifkan. Coba lagi.')
  for (const notification of await registration.getNotifications()) notification.close()
  localStorage.removeItem(pushOwnerKey)
}
