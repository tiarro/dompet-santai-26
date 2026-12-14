import { expect, it } from 'vitest'
import { createHistoryIndex, filterHistory, filterHistoryIndex, historyCsvFilename, historyRange, historyRunningBalances, historyTotals, parseHistoryAmount, validHistoryRange } from '../../app/utils/history'
import { getAccountBalances, noteCategories, noteFingerprint, reviseNote, type MoneyNote } from '../../app/utils/notes'
import type { SavingsMovement } from '../../app/utils/savings'
const expense: MoneyNote = { id: 'expense', type: 'expense', amount: 30000, category: 'food', account: 'cash', date: '2026-10-05', description: 'Makan siang', createdAt: '2026-10-05T01:00:00Z' }
const income: MoneyNote = { ...expense, id: 'income', type: 'income', category: 'other', account: 'savings', amount: 100000 }
it('selects calendar periods across year boundaries and rejects reversed or future ranges', () => {
  expect(historyRange('last-month', '2026-01-05')).toEqual({ from: '2025-12-01', to: '2025-12-31' })
  expect(historyRange('this-month', '2026-10-05')).toEqual({ from: '2026-10-01', to: '2026-10-05' })
  expect(validHistoryRange('2026-10-06', '2026-10-05', '2026-10-05')).toBe(false)
  expect(validHistoryRange('2026-10-01', '2026-10-06', '2026-10-05')).toBe(false)
  expect(validHistoryRange('2026-02-30', '2026-10-05', '2026-10-05')).toBe(false)
})
it('combines search and filters, distinguishes same-id income/expense categories, and summarizes filtered rows', () => {
  const other = { ...expense, id: 'other', category: 'other', amount: 7000 }
  const rows = [expense, income, other, { ...expense, id: 'old', date: '2026-09-30' }]
  const filters = { query: '', type: '' as const, account: '', category: '', from: '2026-10-01', to: '2026-10-05' }
  const result = filterHistory(rows, filters, noteCategories)
  expect(historyTotals(result)).toEqual({ income: 100000, expense: 37000, net: 63000 })
  expect(filterHistory(rows, { ...filters, query: 'MAKAN & MINUM', account: 'cash' }, noteCategories)).toEqual([expense])
  expect(filterHistory(rows, { ...filters, category: 'income:other' }, noteCategories)).toEqual([income])
  expect(filterHistory(rows, { ...filters, type: 'expense', account: 'savings' }, noteCategories)).toEqual([])
  expect(result.map(note => note.id)).toEqual(['other', 'income', 'expense'])
})
it('replaces expenses without double charging, moves wallet/category/date, keeps identity, and can remove receipts', () => {
  const openings = { cash: 450000, bank: 6500000, ewallet: 1500000, savings: 0 }
  const original = { ...expense, amount: 450000, receipt: { name: 'photo.jpg', dataUrl: 'data:image/jpeg;base64,/9j/AA==' } }
  const unchanged = reviseNote([original], original, original, '2026-10-05', undefined, [], openings)
  expect(getAccountBalances(unchanged, '2026-10-05', [], openings).cash).toBe(0)
  const { receipt, ...draft } = original
  const next = reviseNote([original], original, { ...draft, amount: 20000, account: 'bank', category: 'transport', date: '2026-09-30' }, '2026-10-05', undefined, [], openings)
  expect(next[0]?.id).toBe(original.id)
  expect(next[0]?.createdAt).toBe(original.createdAt)
  expect(next[0]?.receipt).toBeUndefined()
  expect(getAccountBalances(next, '2026-10-05', [], openings)).toMatchObject({ cash: 450000, bank: 6480000 })
  expect(original.receipt).toBe(receipt)
})

it('combines amount, date and wallet search with inclusive, optional amount limits using the same index', () => {
  const matching = { ...expense, id: 'matching', amount: 85000, account: 'ewallet' }
  const rows = [
    expense, matching, { ...matching, id: 'other-wallet', account: 'bank' },
    { ...matching, id: 'other-date', date: '2026-10-04' },
    { ...matching, id: 'similar-date', date: '2026-10-15' },
  ]
  const index = createHistoryIndex(rows, noteCategories)
  const filters = { query: '', type: '' as const, account: '', category: '', from: '2026-10-01', to: '2026-10-06' }
  for (const query of ['kemarin Rp 85.000 E-Wallet', '2026-10-05 e-wallet 85000', '05/10/2026 Rp85.000 e-wallet']) {
    expect(filterHistoryIndex(index, { ...filters, query }, '2026-10-06')).toEqual([matching])
  }
  expect(filterHistoryIndex(index, { ...filters, query: '5 Oktober 2026 e-wallet', to: '2026-10-15' }, '2026-10-15')).toEqual([matching])
  expect(filterHistoryIndex(index, { ...filters, query: 'Rp85.000', amountTo: 84999 }, '2026-10-06')).toEqual([])
  expect(filterHistoryIndex(index, { ...filters, amountFrom: 30000, amountTo: 30000 }, '2026-10-06')).toEqual([expense])
  expect(parseHistoryAmount('Rp 85.000')).toBe(85000)
  expect(parseHistoryAmount('85000.50')).toBeNull()
  expect(parseHistoryAmount('-85000')).toBeNull()
  expect(historyCsvFilename('all', historyRange('all', '2026-10-06'))).toBe('laporan-transaksi-semua-tanggal.csv')
})

it('keeps historical balances per wallet across period filters, deposit, withdrawal and backdated edits', () => {
  const openings = { cash: 100_000, bank: 200_000, ewallet: 5_000, savings: 10_000 }
  const cashIncome = { ...income, id: 'cash-funding', account: 'cash', date: '2026-09-30', amount: 20_000 }
  const walletIncome = { ...income, id: 'wallet-funding', account: 'ewallet', amount: 5_000 }
  const bankExpense = { ...expense, id: 'bank-spent', account: 'bank', amount: 50_000 }
  const savingsExpense = { ...expense, id: 'savings-spent', account: 'savings', amount: 5_000, createdAt: '2026-10-05T03:00:00Z' }
  const cashExpense = { ...expense, amount: 15_000, createdAt: '2026-10-05T03:00:00Z' }
  const deposit: SavingsMovement = { id: 'deposit', goalId: 'goal', date: expense.date, createdAt: '2026-10-05T08:00:00+07:00', account: 'cash', amount: 40_000, direction: 'deposit', description: '' }
  const withdrawal: SavingsMovement = { ...deposit, id: 'withdrawal', createdAt: '2026-10-05T02:00:00Z', direction: 'withdraw', account: 'bank', amount: 10_000 }
  const laterBank = { ...bankExpense, id: 'later-bank', amount: 20_000, date: '2026-10-06' }
  const notes = [laterBank, savingsExpense, bankExpense, cashExpense, walletIncome, cashIncome]
  const movements = [withdrawal, deposit]
  const after = historyRunningBalances(notes, movements, openings)
  expect(Object.fromEntries(after)).toEqual({
    'cash-funding': 120_000, 'wallet-funding': 10_000, 'bank-spent': 150_000,
    'savings-spent': 35_000, expense: 65_000, 'later-bank': 140_000,
  })
  expect(getAccountBalances(notes, '2026-10-06', movements, openings)).toEqual({ cash: 65_000, bank: 140_000, savings: 35_000, ewallet: 10_000 })
  const shown = filterHistory(notes, { query: 'Makan', type: '', account: 'cash', category: '', from: '2026-10-01', to: '2026-10-06' }, noteCategories)
  expect(shown.map(note => after.get(note.id))).toEqual([65_000])
  const edited = notes.map(note => note.id === cashIncome.id ? { ...note, amount: 25_000 } : note)
  expect(historyRunningBalances(edited, movements, openings).get(cashExpense.id)).toBe(70_000)
  expect(historyRunningBalances([cashExpense], [], { cash: 0 }).get(cashExpense.id)).toBe(-15_000)
})
it('blocks deleting, reducing, reclassifying or moving spent income and checks the full resulting balances', () => {
  const spent = { ...expense, account: 'savings', amount: 90000 }
  const rows = [income, spent]
  for (const draft of [null, { ...income, amount: 50000 }, { ...income, account: 'bank' }, { ...income, type: 'expense' as const }]) {
    expect(() => reviseNote(rows, income, draft, '2026-10-05')).toThrow(/saldo Tabungan tidak cukup/)
  }
  expect(reviseNote(rows, income, { ...income, amount: 90000 }, '2026-10-05')[0]?.amount).toBe(90000)
  expect(reviseNote(rows, spent, null, '2026-10-05')).toEqual([income])
  expect(reviseNote([income], income, null, '2026-10-05')).toEqual([])
})
it('rejects concurrent modification or deletion and validates replacement drafts', () => {
  expect(() => reviseNote([], expense, expense, '2026-10-05')).toThrow(/tidak ditemukan/)
  expect(() => reviseNote([{ ...expense, description: 'Changed' }], expense, null, '2026-10-05')).toThrow(/sudah berubah/)
  expect(() => reviseNote([expense], expense, { ...expense, amount: -1 }, '2026-10-05')).toThrow(/Periksa/)
  expect(() => reviseNote([expense], expense, { ...expense, date: '2026-10-06' }, '2026-10-05')).toThrow(/Periksa/)
  expect(noteFingerprint({ ...expense })).toBe(noteFingerprint(expense))
})
