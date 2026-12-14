import { describe, expect, it } from 'vitest'
import { normalizeLanguage, translate, translateCategory } from '../../app/utils/language'
import { defaultCategories } from '../../app/utils/categories'
import { defaultSettings } from '../../app/utils/settings'
import { buildNotifications } from '../../app/utils/notifications'
import { createHistoryIndex, filterHistoryIndex, historyDateLabel } from '../../app/utils/history'
import { transactionReportCsv } from '../../app/utils/reports'
import type { MoneyNote } from '../../app/utils/notes'

describe('Indonesian and English UI', () => {
  it('defaults to Indonesian and preserves spacing, interpolation and unknown service messages', () => {
    for (const input of [undefined, null, '', 'fr', 'EN', {}, 1]) expect(normalizeLanguage(input)).toBe('id')
    expect(normalizeLanguage('en')).toBe('en')
    expect(translate('id', 'Sisa ')).toBe('Sisa ')
    expect(translate('en', 'Sisa ')).toBe('Remaining ')
    expect(translate('en', 'Pengingat {time}', { time: '20:00' })).toBe('Reminder at 20:00')
    expect(translate('en', 'Pengingat 20:00')).toBe('Reminder at 20:00')
    expect(translate('en', 'Dompet Tunai masih memiliki saldo atau terhubung ke anggaran. Kosongkan saldo dan ubah dompet anggaran terlebih dahulu.')).toContain('Cash wallet')
    expect(translate('en', 'External service error')).toBe('External service error')
  })

  it('translates built-in categories without changing custom categories or CSV user data', () => {
    expect(translateCategory('en', { id: 'food', label: 'Makan & Minum' })).toBe('Food & Drinks')
    const category = { id: 'custom-owned', label: 'Pemasukan', icon: 'school' }
    expect(translateCategory('en', category)).toBe('Pemasukan')
    const catalog = { ...defaultCategories, expense: [...defaultCategories.expense, category] }
    const note: MoneyNote = { id: 'one', type: 'expense', category: category.id, account: 'cash', amount: 50000, description: 'Pengaturan', date: '2026-12-10', createdAt: '2026-12-10T12:00:00Z' }
    const csv = transactionReportCsv([note], catalog, 'en')
    expect(csv).toContain('"Date","Type","Category","Wallets","Amount (Rp)","Description"')
    expect(csv).toContain('"Expenses","Pemasukan","Cash","50000"')
    expect(csv).toContain('"Pengaturan"')
    expect(note.description).toBe('Pengaturan')
  })

  it('supports English wallet names, relative dates and written dates in history search', () => {
    const note: MoneyNote = { id: 'one', type: 'expense', category: 'food', account: 'cash', amount: 50000, description: 'Makan', date: '2026-12-10', createdAt: '2026-12-10T12:00:00Z' }
    const index = createHistoryIndex([note], defaultCategories)
    const filters = { query: '', type: '' as const, account: '', category: '', from: '2026-12-01', to: '2026-12-11' }
    for (const query of ['cash', 'food drinks', 'yesterday', '10 december 2026', '10 desember 2026']) {
      expect(filterHistoryIndex(index, { ...filters, query }, '2026-12-11')).toEqual([note])
    }
    expect(filterHistoryIndex(index, { ...filters, query: 'today' }, '2026-12-11')).toEqual([])
    expect(historyDateLabel(note.date, 'en-GB')).toBe('10 December 2026')
  })

  it('keeps notification identities stable when switching language', () => {
    const settings = defaultSettings()
    settings.reminders.notes = true
    const input = { now: new Date(2026, 11, 11, 21), bills: [], budgets: [], notes: [], savings: { version: 1 as const, goals: [], movements: [] }, settings, catalog: defaultCategories, financeReady: true, billsReady: true, budgetsReady: true, savingsReady: true }
    const original = buildNotifications(input)
    const english = buildNotifications({ ...input, language: 'en' })
    expect(english.map(item => item.readKey)).toEqual(original.map(item => item.readKey))
    expect(english[0]?.title).toBe('Have you added an entry today?')
    expect(english[0]?.description).toContain('record your income')
  })
})
