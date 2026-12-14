/* Shared by the production PWA worker and the localhost development worker. */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
const pushOwnerDatabase = 'dompet-santai-push-owner-v1'
function pushOwner(change, key = 'owner') {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(pushOwnerDatabase, 1)
    let failed = false
    const fail = error => { failed = true; reject(error) }
    request.onupgradeneeded = () => request.result.createObjectStore('settings')
    request.onerror = () => fail(request.error)
    request.onblocked = () => fail(new Error('Push storage blocked'))
    request.onsuccess = () => {
      const db = request.result
      if (failed) { db.close(); return }
      db.onversionchange = () => db.close()
      try {
        const transaction = db.transaction('settings', change === undefined ? 'readonly' : 'readwrite')
        const store = transaction.objectStore('settings')
        const result = change === undefined ? store.get(key) : store.put(change, key)
        transaction.oncomplete = () => { db.close(); resolve(result.result) }
        transaction.onabort = () => { db.close(); fail(transaction.error) }
      } catch (error) { db.close(); fail(error) }
    }
  })
}
self.addEventListener('message', event => {
  if (event.data?.type === 'APP_LANGUAGE') {
    event.waitUntil(pushOwner(event.data.language === 'en' ? 'en' : 'id', 'language')
      .then(() => event.ports[0]?.postMessage({ saved: true }), () => event.ports[0]?.postMessage({ saved: false })))
    return
  }
  if (event.data?.type !== 'PUSH_OWNER') return
  event.waitUntil(pushOwner(typeof event.data.owner === 'string' ? event.data.owner : '')
    .then(() => event.ports[0]?.postMessage({ saved: true }), () => event.ports[0]?.postMessage({ saved: false })))
})
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let data
    try { data = event.data?.json() } catch { return }
    if (!data || data.kind !== 'notes' || data.owner !== await pushOwner()) return
    if (typeof data.expiresAt !== 'number' || data.expiresAt <= Date.now()) return
    const english = await pushOwner(undefined, 'language') === 'en'
    await self.registration.showNotification(english ? 'Have you added an entry today?' : 'Sudah mencatat hari ini?', {
      body: english ? 'Take a moment to record your income or expenses in Dompet Santai.' : 'Luangkan sebentar untuk mencatat pemasukan atau pengeluaranmu di Dompet Santai.',
      lang: english ? 'en' : 'id',
      icon: '/pwa.svg', badge: '/pwa.svg', tag: 'dompet-santai-notes-' + data.date,
      data: { url: '/?pengingat=catatan' },
    })
  })())
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    const destination = new URL('/?pengingat=catatan', self.location.origin).href
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue
      await client.navigate(destination)
      await client.focus()
      return
    }
    await self.clients.openWindow(destination)
  })())
})
