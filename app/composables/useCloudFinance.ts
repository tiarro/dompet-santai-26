import { defaultCategories, type CustomCategory } from '~/utils/categories'
import { defaultSettings, readSettings, type AppSettings } from '~/utils/settings'
import { noteAccounts, type MoneyNote } from '~/utils/notes'
import { emptySavings, type SavingsState } from '~/utils/savings'
import type { MonthlyBudget } from '~/utils/budgets'
import type { Database, Json } from '#shared/types/database'
import { snapshotFingerprint } from '~/utils/cloudSnapshot'
import { activateOfflineFinanceOwner, clearOfflineFinanceOwner, readOfflineFinance, saveOfflineFinance } from '~/utils/offlineFinanceCache'

export interface CloudProfile {
  username: string
  bio: string
  gender: string
  onboardingGoal: string
  payday: string
  onboardingBalance: number
  onboardingAccounts: string[]
  onboardingCompleted: boolean
}

export interface CloudFinanceData {
  profile: CloudProfile
  settings: AppSettings
  customCategories: CustomCategory[]
  notes: MoneyNote[]
  budgets: MonthlyBudget[]
  savings: SavingsState
}

interface CloudState {
  owner: string
  ready: boolean
  readOnlyOffline: boolean
  loading: boolean
  error: string
  data: CloudFinanceData
  fingerprint: string
}

const defaultProfile = (): CloudProfile => ({
  username: '', bio: '', gender: '', onboardingGoal: '', payday: '25',
  onboardingBalance: 0, onboardingAccounts: [], onboardingCompleted: false,
})

const emptyCloudData = (): CloudFinanceData => ({
  profile: defaultProfile(),
  settings: defaultSettings(),
  customCategories: [],
  notes: [],
  budgets: [],
  savings: emptySavings(),
})

type SnapshotWire = {
  _meta?: { fingerprint?: string }
  profile?: Record<string, any> | null
  settings?: Record<string, any> | null
  wallets?: Record<string, any>[]
  categories?: Record<string, any>[]
  transactions?: Record<string, any>[]
  budgets?: Record<string, any>[]
  goals?: Record<string, any>[]
  movements?: Record<string, any>[]
}

function dataUrlToBlob(dataUrl: string) {
  const [header, encoded] = dataUrl.split(',', 2)
  if (!header || !encoded) throw new Error('Foto struk tidak valid.')
  const mime = header.match(/^data:([^;]+);base64$/)?.[1]
  if (mime !== 'image/jpeg') throw new Error('Foto struk harus berupa JPEG.')
  const binary = atob(encoded)
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
  return new Blob([bytes], { type: mime })
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Foto tidak bisa dibaca.'))
    reader.onerror = () => reject(reader.error ?? new Error('Foto tidak bisa dibaca.'))
    reader.readAsDataURL(blob)
  })
}

function accountDefaults(data: SnapshotWire) {
  const balances = Object.fromEntries(noteAccounts.map(account => [account.id, 0]))
  const active = new Set<string>()
  for (const wallet of data.wallets ?? []) {
    if (typeof wallet.code === 'string' && Object.hasOwn(balances, wallet.code)) {
      balances[wallet.code] = Number(wallet.opening_balance) || 0
      if (wallet.active) active.add(wallet.code)
    }
  }
  return { balances, activeAccounts: active.size ? [...active] : ['cash', 'bank', 'ewallet'] }
}

export function useCloudFinance() {
  const supabase = useSupabaseClient<Database>()
  const user = useSupabaseUser()
  const state = useState<CloudState>('dompet-santai-cloud-finance', () => ({
    owner: '', ready: false, readOnlyOffline: false, loading: false, error: '', fingerprint: '', data: emptyCloudData(),
  }))
  const online = useState('dompet-santai-online', () => true)
  // Supabase's claims state normally exposes `sub`, while mocked or older
  // session payloads can expose the same identifier as `id`. Accept both so
  // the cloud ledger does not remain stuck in its loading state when the
  // session has already been established.
  const owner = computed(() => user.value?.sub ?? (user.value as { id?: string } | null)?.id ?? '')
  const saving = useState('dompet-santai-cloud-saving', () => false)
  const requestVersion = useState('dompet-santai-cloud-request', () => 0)
  const lastSyncedAt = useState('dompet-santai-cloud-synced-at', () => 0)

  async function cacheSnapshot(id: string, data: CloudFinanceData, version: number) {
    const isCurrent = () => owner.value === id && requestVersion.value === version
    try {
      if (await saveOfflineFinance(id, data, isCurrent) && isCurrent()) activateOfflineFinanceOwner(id)
    } catch { /* Cache failures must not invalidate a successful cloud operation. */ }
  }

  async function receiptFromStorage(path: string, name: string) {
    const metadata = { name, dataUrl: '', path }
    try {
      const { data, error } = await supabase.storage.from('receipts').createSignedUrl(path, 3600)
      if (error || !data?.signedUrl) return metadata
      const response = await fetch(data.signedUrl, { cache: 'no-store' })
      if (!response.ok) return metadata
      return { ...metadata, dataUrl: await blobToDataUrl(await response.blob()) }
    } catch {
      return metadata
    }
  }

  async function mapSnapshot(raw: unknown): Promise<CloudFinanceData> {
    const wire = (raw ?? {}) as SnapshotWire
    const profile = wire.profile ?? {}
    const accounts = accountDefaults(wire)
    const settings = defaultSettings()
    settings.openingBalances = accounts.balances
    settings.activeAccounts = accounts.activeAccounts
    if (wire.settings) {
      settings.theme = ['light', 'dark', 'system'].includes(wire.settings.theme) ? wire.settings.theme : settings.theme
      settings.reminders = {
        notes: !!wire.settings.notes_reminders,
        time: typeof wire.settings.reminder_time === 'string' ? wire.settings.reminder_time.slice(0, 5) : '20:00',
        savings: wire.settings.savings_reminders !== false,
      }
      settings.revision = Number(wire.settings.revision) || 0
    }

    const categories = (wire.categories ?? []).filter(item => !item.is_system).map(item => ({
      id: String(item.code),
      type: item.type as 'income' | 'expense',
      label: String(item.label),
      icon: String(item.icon),
      ...(item.archived ? { archived: true } : {}),
    }))

    const notes = await Promise.all((wire.transactions ?? []).map(async item => {
      const receipt = item.receipt_path && item.receipt_name
        ? await receiptFromStorage(String(item.receipt_path), String(item.receipt_name))
        : undefined
      return {
        id: String(item.id), type: item.type as 'income' | 'expense', amount: Number(item.amount),
        category: String(item.category_code), account: String(item.account_code),
        date: String(item.occurred_on), description: String(item.description ?? ''),
        createdAt: String(item.created_at ?? new Date().toISOString()),
        ...(receipt ? { receipt } : {}),
      } satisfies MoneyNote
    }))

    const budgets = (wire.budgets ?? []).map(item => ({
      month: String(item.month_start).slice(0, 7),
      category: String(item.category_code),
      limit: Number(item.limit_amount),
      ...(item.default_account ? { defaultAccount: String(item.default_account) } : {}),
    }))
    const goals = (wire.goals ?? []).map(item => ({
      id: String(item.id), name: String(item.name), target: Number(item.target), icon: String(item.icon),
      deadline: item.deadline ? String(item.deadline) : '', reminderDay: Number(item.reminder_day) || 0,
      archived: !!item.archived, deleted: !!item.deleted, revision: Number(item.revision) || 1,
      createdAt: String(item.created_at ?? new Date().toISOString()),
    }))
    const movements = (wire.movements ?? []).map(item => ({
      id: String(item.id), goalId: String(item.goal_id), direction: item.direction as 'deposit' | 'withdraw',
      amount: Number(item.amount), account: String(item.account_code), date: String(item.movement_date),
      description: String(item.description ?? ''), createdAt: String(item.created_at ?? new Date().toISOString()),
    }))

    return {
      profile: {
        username: String(profile.username ?? user.value?.user_metadata?.username ?? ''),
        bio: String(profile.bio ?? user.value?.user_metadata?.bio ?? ''),
        gender: String(profile.gender ?? user.value?.user_metadata?.gender ?? ''),
        onboardingGoal: String(profile.onboarding_goal ?? ''),
        payday: String(profile.payday ?? '25'),
        onboardingBalance: Number(profile.onboarding_balance) || 0,
        onboardingAccounts: Array.isArray(profile.onboarding_accounts) ? profile.onboarding_accounts.map(String) : [],
        onboardingCompleted: !!profile.onboarding_completed_at,
      },
      settings,
      customCategories: categories,
      notes,
      budgets,
      savings: { version: 1, goals, movements },
    }
  }

  function defaultCategoriesForPayload(custom: CustomCategory[]) {
    return (['expense', 'income'] as const).flatMap(type => [
      ...defaultCategories[type].map(category => ({ type, code: category.id, label: category.label, icon: category.icon, archived: false, is_system: true })),
      ...custom.filter(category => category.type === type).map(category => ({ type, code: category.id, label: category.label, icon: category.icon, archived: !!category.archived, is_system: false })),
    ])
  }

  async function payloadFor(data: CloudFinanceData, id: string) {
    const uploaded: string[] = []
    const transactions = []
    for (const note of data.notes) {
      let receiptPath = note.receipt?.path
      if (note.receipt && !receiptPath) {
        receiptPath = id + '/' + note.id + '/' + crypto.randomUUID() + '.jpg'
        const { error } = await supabase.storage.from('receipts').upload(receiptPath, dataUrlToBlob(note.receipt.dataUrl), {
          contentType: 'image/jpeg', upsert: false, cacheControl: '0',
        })
        if (error) {
          for (const path of uploaded) await supabase.storage.from('receipts').remove([path])
          throw new Error('Foto struk belum tersimpan. Coba lagi saat koneksi tersedia.')
        }
        uploaded.push(receiptPath)
      }
      transactions.push({
        id: note.id, type: note.type, amount: note.amount, category_type: note.type,
        category_code: note.category, account_code: note.account, occurred_on: note.date,
        description: note.description, receipt_name: note.receipt?.name ?? null, receipt_path: receiptPath ?? null,
        revision: 1, created_at: note.createdAt,
      })
    }
    return {
      payload: {
        profile: {
          username: data.profile.username, bio: data.profile.bio, gender: data.profile.gender,
          onboarding_goal: data.profile.onboardingGoal, payday: data.profile.payday,
          onboarding_balance: data.profile.onboardingBalance, onboarding_accounts: data.profile.onboardingAccounts,
          onboarding_completed: data.profile.onboardingCompleted,
        },
        settings: {
          theme: data.settings.theme, notes_reminders: data.settings.reminders.notes,
          reminder_time: data.settings.reminders.time + ':00', savings_reminders: data.settings.reminders.savings,
          revision: data.settings.revision,
        },
        wallets: noteAccounts.map(account => ({
          code: account.id, opening_balance: data.settings.openingBalances[account.id] ?? 0,
          active: data.settings.activeAccounts.includes(account.id),
        })),
        categories: defaultCategoriesForPayload(data.customCategories),
        transactions,
        budgets: data.budgets.map(budget => ({
          month_start: budget.month + '-01', category_code: budget.category, limit_amount: budget.limit,
          default_account: budget.defaultAccount ?? null,
        })),
        goals: data.savings.goals.map(goal => ({
          id: goal.id, name: goal.name, target: goal.target, icon: goal.icon,
          deadline: goal.deadline || null, reminder_day: goal.reminderDay, archived: goal.archived,
          deleted: goal.deleted, revision: goal.revision, created_at: goal.createdAt,
        })),
        movements: data.savings.movements.map(movement => ({
          id: movement.id, goal_id: movement.goalId, direction: movement.direction, amount: movement.amount,
          account_code: movement.account, movement_date: movement.date, description: movement.description,
          created_at: movement.createdAt,
        })),
      },
      uploaded,
    }
  }

  async function save(next: CloudFinanceData, guard?: { owner: string; fingerprint: string }) {
    const id = owner.value
    if (guard && (guard.owner !== id || guard.fingerprint !== state.value.fingerprint)) throw Object.assign(new Error('Data atau akun berubah. Coba sinkronkan kembali.'), { code: '40001' })
    if (!id) throw new Error('Silakan masuk kembali.')
    if (!online.value) throw new Error('Tidak ada koneksi internet. Data belum tersimpan.')
    const expected = state.value.fingerprint
    if (state.value.owner === id && state.value.ready && state.value.error && !saving.value) {
      await refresh()
      if (owner.value !== id) throw new Error('Akun berubah. Silakan masuk kembali.')
      if (state.value.error) throw new Error(state.value.error)
      if (state.value.fingerprint !== expected) {
        throw Object.assign(new Error('Data cloud berubah di perangkat lain. Muat ulang data sebelum mencoba lagi.'), { code: '40001' })
      }
    }
    if (state.value.readOnlyOffline) throw new Error('Tunggu data terbaru dimuat sebelum menyimpan perubahan.')
    if (!state.value.ready || state.value.owner !== id || state.value.error) throw new Error(state.value.error || 'Muat ulang data sebelum menyimpan.')
    if (saving.value) throw new Error('Penyimpanan lain masih berjalan. Coba lagi setelah selesai.')
    const version = ++requestVersion.value
    saving.value = true
    state.value.loading = false
    try {
      // Freeze the proposal before asynchronous uploads or refreshes can change it.
      const prepared = await payloadFor(JSON.parse(JSON.stringify(next)), id)
      if (owner.value !== id) throw new Error('Akun berubah. Silakan masuk kembali.')
      const payload = { ...prepared.payload, _meta: { expected_fingerprint: expected } }
      const { data: result, error } = await supabase.rpc('replace_finance_snapshot', { payload: payload as Json })
      if (error) {
        // Only explicit database rejection proves the uploaded files are unreferenced.
        // A lost network response may have committed, so retain those objects.
        if (error.code === '40001' || error.code === '23505') {
          if (prepared.uploaded.length) await supabase.storage.from('receipts').remove(prepared.uploaded)
        }
        const message = error.code === '40001'
          ? 'Data cloud berubah di perangkat lain. Muat ulang data sebelum mencoba lagi.'
          : error.message || 'Data belum tersimpan ke Supabase. Muat ulang sebelum mencoba lagi.'
        if (owner.value === id) state.value.error = message
        throw Object.assign(new Error(message), { code: error.code })
      }
      const mapped = await mapSnapshot(result)
      if (owner.value === id && version === requestVersion.value) {
        state.value = { owner: id, ready: true, readOnlyOffline: false, loading: false, error: '', fingerprint: snapshotFingerprint(result), data: mapped }
        lastSyncedAt.value = Date.now()
        await cacheSnapshot(id, mapped, version)
      }
      // Retain previously committed receipt objects: another tab or a backup may
      // still reference them. Cleanup belongs in a server-side retention job.
    } finally {
      saving.value = false
    }
  }

  function clear() {
    ++requestVersion.value
    lastSyncedAt.value = 0
    clearOfflineFinanceOwner()
    state.value = { owner: '', ready: false, readOnlyOffline: false, loading: false, error: '', fingerprint: '', data: emptyCloudData() }
  }

  async function refresh() {
    const id = owner.value
    if (state.value.owner !== id) clear()
    if (!id || saving.value) return
    const version = ++requestVersion.value
    if (!online.value) {
      try {
        const cached = await readOfflineFinance(id)
        if (owner.value !== id || version !== requestVersion.value) return
        if (cached) {
          state.value = { owner: id, ready: true, readOnlyOffline: true, loading: false, error: '', fingerprint: '', data: cached.data }
          try { activateOfflineFinanceOwner(id) } catch { /* The authenticated tab can still use its cached snapshot. */ }
          return
        }
      } catch { /* Fall through to the normal offline message. */ }
      if (owner.value !== id || version !== requestVersion.value) return
      if (state.value.owner === id && state.value.ready) {
        state.value = { ...state.value, readOnlyOffline: true, loading: false, error: '' }
        return
      }
      state.value.error = 'Tidak ada koneksi internet dan belum ada salinan data di perangkat ini.'
      return
    }
    state.value = { ...state.value, owner: id, loading: true }
    try {
      const { data: result, error } = await supabase.rpc('get_finance_snapshot')
      if (error) throw new Error(error.message || 'Data Supabase belum bisa dimuat.')
      const mapped = await mapSnapshot(result)
      if (owner.value !== id || version !== requestVersion.value) return
      state.value = { owner: id, ready: true, readOnlyOffline: false, loading: false, error: '', fingerprint: snapshotFingerprint(result), data: mapped }
      lastSyncedAt.value = Date.now()
      await cacheSnapshot(id, mapped, version)
    } catch (reason) {
      if (owner.value === id && version === requestVersion.value) {
        state.value = { ...state.value, loading: false, error: reason instanceof Error ? reason.message : 'Data Supabase belum bisa dimuat.' }
      }
    }
  }

  async function saveOnboarding(input: { username: string; goal: string; payday: string; openingBalances: Record<string, number> }) {
    if (!Object.hasOwn(input.openingBalances, 'cash')) throw new Error('Masukkan saldo awal Tunai, atau isi 0 jika belum ada saldo.')
    const activeAccounts = noteAccounts.filter(account => account.id !== 'savings' && Object.hasOwn(input.openingBalances, account.id)).map(account => account.id)
    const openingBalances = Object.fromEntries(noteAccounts.map(account => [account.id, activeAccounts.includes(account.id) ? input.openingBalances[account.id] : 0]))
    const settings = readSettings(JSON.stringify({ ...state.value.data.settings, openingBalances, activeAccounts }))
    const onboardingBalance = Object.values(settings.openingBalances).reduce((total, balance) => total + balance, 0)
    const next = {
      ...state.value.data,
      profile: { ...state.value.data.profile, username: input.username, onboardingGoal: input.goal, payday: input.payday, onboardingBalance, onboardingAccounts: activeAccounts, onboardingCompleted: true },
      settings,
    }
    await save(next)
  }

  return {
    data: computed(() => state.value.data),
    ready: computed(() => state.value.ready && state.value.owner === owner.value),
    readOnlyOffline: computed(() => state.value.readOnlyOffline && state.value.owner === owner.value),
    loading: computed(() => state.value.loading),
    lastSyncedAt: readonly(lastSyncedAt),
    error: computed(() => state.value.error),
    online,
    saving,
    fingerprint: computed(() => state.value.fingerprint),
    clear,
    refresh,
    save,
    saveOnboarding,
  }
}
