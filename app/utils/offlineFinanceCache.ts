import type { CloudFinanceData } from '~/composables/useCloudFinance'
import { validateDocuments } from './backup'

const databaseName = 'dompet-santai-readonly-cache'
const storeName = 'snapshots'
const activeOwnerKey = 'dompet-santai-offline-owner'

interface CachedSnapshot {
  owner: string
  savedAt: string
  data: CloudFinanceData
}

export function parseOfflineFinance(value: unknown, owner: string): CachedSnapshot | null {
  try {
    const cached = value as CachedSnapshot
    if (!cached || !owner || cached.owner !== owner || typeof cached.savedAt !== 'string'
      || !Number.isFinite(Date.parse(cached.savedAt)) || !cached.data?.profile) return null
    const { data } = cached
    const documents = validateDocuments({
      settings: JSON.stringify(data.settings), categories: JSON.stringify(data.customCategories),
      notes: JSON.stringify(data.notes), budgets: JSON.stringify(data.budgets), savings: JSON.stringify(data.savings),
    })
    return { owner, savedAt: cached.savedAt, data: {
      profile: data.profile, settings: documents.settings, customCategories: documents.categories,
      notes: documents.notes.map(({ receipt: _receipt, ...note }) => note),
      budgets: documents.budgets, savings: documents.savings,
    } }
  } catch { return null }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 2)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'owner' })
    }
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Penyimpanan offline sedang diperbarui di tab lain.'))
  })
}

export async function saveOfflineFinance(owner: string, data: CloudFinanceData, isCurrent = () => true) {
  if (!import.meta.client || !owner || !isCurrent()) return false
  const snapshot = parseOfflineFinance({ owner, savedAt: new Date().toISOString(), data }, owner)
  if (!snapshot) return false
  const database = await openDatabase()
  try {
    if (!isCurrent()) return false
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite')
      transaction.objectStore(storeName).put(snapshot)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
    return true
  } finally {
    database.close()
  }
}

export async function readOfflineFinance(owner: string): Promise<CachedSnapshot | null> {
  if (!import.meta.client || !owner) return null
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(storeName, 'readonly').objectStore(storeName).get(owner)
      request.onsuccess = () => resolve(parseOfflineFinance(request.result, owner))
      request.onerror = () => reject(request.error)
    })
  } finally {
    database.close()
  }
}

export function activateOfflineFinanceOwner(owner: string) {
  if (import.meta.client && owner) localStorage.setItem(activeOwnerKey, owner)
}

export function clearOfflineFinanceOwner() {
  try { if (import.meta.client) localStorage.removeItem(activeOwnerKey) } catch { /* Storage may be unavailable during logout. */ }
}
