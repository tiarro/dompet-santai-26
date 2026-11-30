import { describe, expect, it } from 'vitest'
import { transactionReportCsv } from '../../app/utils/reports'
import { noteCategories, type MoneyNote } from '../../app/utils/notes'

const note: MoneyNote = { id: 'one', type: 'expense', category: 'food', account: 'cash', date: '2026-01-15', amount: 5000, description: 'Makan', createdAt: '2026-01-15T12:00:00Z' }

describe('transaction CSV report', () => {
  it('exports machine-readable rupiah with Indonesian labels and a UTF-8 BOM', () => {
    const csv = transactionReportCsv([note], noteCategories)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"2026-01-15","Pengeluaran","Makan & Minum","Tunai","5000","Makan"')
    expect(csv.split('\r\n')).toHaveLength(2)
  })
  it('quotes commas, double quotes, and newlines without corrupting the cell', () => {
    expect(transactionReportCsv([{ ...note, description: 'Makan, "siang"\nbersama' }], noteCategories))
      .toContain('"Makan, ""siang""\nbersama"')
  })
  it.each(['=1+1', '+SUM(A1)', '-1+2', '@SUM(A1)', '\t=1+1'])('keeps spreadsheet formula text inert: %s', description => {
    const csv = transactionReportCsv([{ ...note, description }], noteCategories)
    expect(csv).toContain('"\'' + description + '"')
  })
  it('handles empty reports and distinguishes income categories from expense categories', () => {
    expect(transactionReportCsv([], noteCategories).split('\r\n')).toHaveLength(1)
    const csv = transactionReportCsv([{ ...note, type: 'income', category: 'salary' }], noteCategories)
    expect(csv).toContain('"Pemasukan","Gaji","Tunai"')
    expect(transactionReportCsv([{ ...note, category: 'missing', account: 'missing' }], noteCategories))
      .toContain('"Kategori tidak tersedia","Dompet tidak tersedia"')
  })
})
