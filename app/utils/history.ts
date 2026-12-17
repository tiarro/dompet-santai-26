import { localDate, noteAccounts, validNoteDate, type MoneyNote, type NoteType } from './notes'
import type { CategoryCatalog } from './categories'
import type { SavingsMovement } from './savings'
import { translate, translateCategory } from './language'

export interface HistoryFilters {
  query: string
  type: NoteType | ''
  account: string
  category: string
  from: string
  to: string
  amountFrom?: number | null
  amountTo?: number | null
}

export type HistoryPeriod = 'this-month' | 'last-month' | 'custom' | 'all'
export const historyPageSize = 20
const dateFormatters = new Map<string, Intl.DateTimeFormat>()
const accounts = new Map(noteAccounts.map(account => [account.id, account.label]))
const monthNames = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember']
const writtenDate = new RegExp('\\b(\\d{1,2}) (' + monthNames.join('|') + ') (\\d{4})\\b', 'g')
const englishMonths = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const englishWrittenDate = new RegExp('\\b(\\d{1,2}) (' + englishMonths.join('|') + ') (\\d{4})\\b', 'g')

export function historyRange(period: Exclude<HistoryPeriod, 'custom'>, today: string) {
  const now = new Date(today + 'T12:00:00')
  if (period === 'all') return { from: '1900-01-01', to: today }
  if (period === 'last-month') return {
    from: localDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    to: localDate(new Date(now.getFullYear(), now.getMonth(), 0)),
  }
  return { from: today.slice(0, 7) + '-01', to: today }
}

export function validHistoryRange(from: string, to: string, today: string) {
  return validNoteDate(from) && validNoteDate(to) && from <= to && to <= today
}

export function historyCsvFilename(period: HistoryPeriod, range: { from: string; to: string }) {
  const suffix = period === 'all' ? 'semua-tanggal' : range.from + '-' + range.to
  return 'laporan-transaksi-' + suffix + '.csv'
}

export function historyDateLabel(date: string, locale = 'id-ID') {
  let formatter = dateFormatters.get(locale)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    dateFormatters.set(locale, formatter)
  }
  return formatter.format(new Date(date + 'T12:00:00'))
}

export function historyYesterday(today: string) {
  const yesterday = new Date(today + 'T12:00:00')
  yesterday.setDate(yesterday.getDate() - 1)
  return localDate(yesterday)
}

function normalize(text: string) {
  return text.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function parseHistoryAmount(value: string): number | null {
  const text = normalize(value)
  if (!/^(?:rp\s*)?(?:\d{1,3}(?:[.,]\d{3})+|\d+)$/.test(text)) return null
  const amount = Number(text.replace(/\D/g, ''))
  return Number.isSafeInteger(amount) ? amount : null
}

function ledgerOrder(a: { date: string; time: number; id: string }, b: { date: string; time: number; id: string }) {
  return a.date.localeCompare(b.date) || a.time - b.time || a.id.localeCompare(b.id)
}

// Build searchable fields and sort only when the source notes or categories change.
export function createHistoryIndex(notes: MoneyNote[], catalog: CategoryCatalog) {
  const labels = new Map(Object.entries(catalog).flatMap(([kind, categories]) =>
    categories.map(category => [kind + ':' + category.id, category.label + ' ' + translateCategory('en', category)] as const)))
  const dates = new Map<string, string>()
  return notes.map(note => {
    let dateText = dates.get(note.date)
    if (!dateText) {
      const [year, month, day] = note.date.split('-')
      dateText = [note.date, historyDateLabel(note.date), historyDateLabel(note.date, 'en-GB'), [day, month, year].join('/'), [day, month, year].join('-')].join(' ')
      dates.set(note.date, dateText)
    }
    const category = note.type + ':' + note.category
    return {
      note, category, date: note.date, id: note.id, time: Date.parse(note.createdAt),
      text: normalize([note.description, labels.get(category), accounts.get(note.account), translate('en', accounts.get(note.account)), dateText].join(' ')),
    }
  }).sort((a, b) => ledgerOrder(b, a))
}

type HistoryIndex = ReturnType<typeof createHistoryIndex>

export function filterHistoryIndex(index: HistoryIndex, filters: HistoryFilters, today: string) {
  const dates = new Set<string>()
  const captureDate = (date: string) => {
    dates.add(date)
    return ' '
  }
  const captureDayMonth = (day: string, month: string, year: string) =>
    captureDate([year, month.padStart(2, '0'), day.padStart(2, '0')].join('-'))
  const query = normalize(filters.query)
    .replace(/\b(?:hari ini|today)\b/g, () => captureDate(today))
    .replace(/\b(?:kemarin|yesterday)\b/g, () => captureDate(historyYesterday(today)))
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, captureDate)
    .replace(/\b(\d{1,2})([/-])(\d{1,2})\2(\d{4})\b/g, (_, day, _separator, month, year) => captureDayMonth(day, month, year))
    .replace(writtenDate, (_, day, month, year) => captureDayMonth(day, String(monthNames.indexOf(month) + 1), year))
    .replace(englishWrittenDate, (_, day, month, year) => captureDayMonth(day, String(englishMonths.indexOf(month) + 1), year))
  const terms = query.match(/\brp\s*\d+(?:[.,]\d{3})*(?!\d)|\S+/g) ?? []
  const matchers = terms.map(term => {
    return { term, amount: parseHistoryAmount(term), currency: /^rp\s*\d/.test(term) }
  })
  const result: MoneyNote[] = []
  for (const row of index) {
    const { note } = row
    if (note.date < filters.from || note.date > filters.to
      || (dates.size > 0 && !dates.has(note.date))
      || (filters.type && note.type !== filters.type)
      || (filters.account && note.account !== filters.account)
      || (filters.category && row.category !== filters.category)
      || (filters.amountFrom != null && note.amount < filters.amountFrom)
      || (filters.amountTo != null && note.amount > filters.amountTo)) continue
    if (matchers.every(({ term, amount, currency }) => note.amount === amount || (!currency && row.text.includes(term)))) {
      result.push(note)
    }
  }
  return result
}

export function filterHistory(notes: MoneyNote[], filters: HistoryFilters, catalog: CategoryCatalog, today = filters.to) {
  return filterHistoryIndex(createHistoryIndex(notes, catalog), filters, today)
}

export function historyTotals(notes: MoneyNote[]) {
  let income = 0
  let expense = 0
  for (const note of notes) {
    if (note.type === 'income') income += note.amount
    else expense += note.amount
  }
  return { income, expense, net: income - expense }
}

export function historyRunningBalances(notes: MoneyNote[], movements: SavingsMovement[], openings: Record<string, number>) {
  const balances = Object.fromEntries(noteAccounts.map(account => [account.id, openings[account.id] ?? account.openingBalance]))
  const events = [
    ...notes.map(note => ({ ...note, time: Date.parse(note.createdAt), kind: 'note' as const })),
    ...movements.map(move => ({ ...move, time: Date.parse(move.createdAt), kind: 'movement' as const })),
  ].sort(ledgerOrder)
  const after = new Map<string, number>()
  for (const event of events) {
    if (event.kind === 'note') {
      const balance = (balances[event.account] ?? 0) + (event.type === 'income' ? event.amount : -event.amount)
      balances[event.account] = balance
      after.set(event.id, balance)
    } else {
      const amount = event.direction === 'deposit' ? event.amount : -event.amount
      balances[event.account] = (balances[event.account] ?? 0) - amount
      balances.savings = (balances.savings ?? 0) + amount
    }
  }
  return after
}

