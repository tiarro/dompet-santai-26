import { describe, expect, it } from 'vitest'
import { parseOfflineFinance } from '../../app/utils/offlineFinanceCache'
import { defaultSettings } from '../../app/utils/settings'
import { emptySavings } from '../../app/utils/savings'
import type { CloudFinanceData } from '../../app/composables/useCloudFinance'

function snapshot() {
  const settings = defaultSettings()
  settings.openingBalances.cash = 100000
  const data: CloudFinanceData = {
    profile: { username: 'Rani', bio: '', gender: '', onboardingGoal: 'all', payday: '25', onboardingBalance: 100000, onboardingAccounts: ['cash'], onboardingCompleted: true },
    settings, customCategories: [], budgets: [], savings: emptySavings(),
    notes: [{ id: 'one', type: 'expense', amount: 1000, account: 'cash', category: 'food', date: '2026-01-01', description: 'Makan', createdAt: '2026-01-01T12:00:00Z' }],
  }
  return { owner: 'account-a', savedAt: '2026-01-01T12:00:00Z', data }
}

describe('offline finance snapshot validation', () => {
  it('accepts complete snapshots only for the requested account', () => {
    const value = snapshot()
    expect(parseOfflineFinance(value, 'account-a')).toEqual(value)
    expect(parseOfflineFinance(value, 'account-b')).toBeNull()
    expect(parseOfflineFinance(value, '')).toBeNull()
  })
  it('rejects missing, malformed, and financially inconsistent snapshots', () => {
    for (const value of [null, {}, { ...snapshot(), savedAt: 'invalid' }, { ...snapshot(), data: {} }]) {
      expect(parseOfflineFinance(value, 'account-a')).toBeNull()
    }
    const value = snapshot()
    value.data.settings.openingBalances.cash = 0
    expect(parseOfflineFinance(value, 'account-a')).toBeNull()
  })
  it('excludes receipt bytes and storage paths from cached copies without mutating cloud data', () => {
    const value = snapshot()
    value.data.notes[0]!.receipt = { name: 'struk.jpg', dataUrl: 'data:image/jpeg;base64,/9j/AA==', path: 'account-a/struk.jpg' }
    const cached = parseOfflineFinance(value, 'account-a')
    expect(cached?.data.notes[0]?.receipt).toBeUndefined()
    expect(value.data.notes[0]?.receipt?.path).toBe('account-a/struk.jpg')
  })
})
