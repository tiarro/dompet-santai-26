import type { CategoryCatalog } from './categories'
import { noteAccounts, type MoneyNote } from './notes'

function csvCell(value: string | number) {
  let text = String(value)
  if (typeof value === 'string' && /^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function transactionReportCsv(notes: MoneyNote[], catalog: CategoryCatalog) {
  const rows = [
    ['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Nominal (Rp)', 'Keterangan'],
    ...notes.map(note => [
      note.date,
      note.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      catalog[note.type].find(category => category.id === note.category)?.label ?? 'Kategori tidak tersedia',
      noteAccounts.find(account => account.id === note.account)?.label ?? 'Dompet tidak tersedia',
      note.amount,
      note.description,
    ]),
  ]
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n')
}
