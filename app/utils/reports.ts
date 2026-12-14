import type { CategoryCatalog } from './categories'
import { noteAccounts, type MoneyNote } from './notes'
import { translate, translateCategory, type AppLanguage } from './language'

function csvCell(value: string | number) {
  let text = String(value)
  if (typeof value === 'string' && /^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function transactionReportCsv(notes: MoneyNote[], catalog: CategoryCatalog, language: AppLanguage = 'id') {
  const t = (text: string) => translate(language, text)
  const rows = [
    ['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Nominal (Rp)', 'Keterangan'].map(t),
    ...notes.map(note => [
      note.date,
      t(note.type === 'income' ? 'Pemasukan' : 'Pengeluaran'),
      translateCategory(language, catalog[note.type].find(category => category.id === note.category)),
      t(noteAccounts.find(account => account.id === note.account)?.label ?? 'Dompet tidak tersedia'),
      note.amount,
      note.description,
    ]),
  ]
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n')
}
