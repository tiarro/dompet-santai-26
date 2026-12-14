import { describe, expect, it } from 'vitest'
import { editRupiahInput, formatRupiahInput, parseRupiahInput } from '../../app/utils/rupiahInput'

describe('whole rupiah input', () => {
  it.each(['150000', '150.000', 'Rp 150.000', 'Rp\u00a0150.000,00', '000150000'])('accepts equivalent Indonesian amounts: %s', text => {
    expect(parseRupiahInput(text)).toBe('150000')
  })

  it.each(['abc123', '12abc34', '-150000', '+150000', '1e6', '1E6', '1.50', '12.00', 'Rp 1.500,50', '1,500.00', '$150000', '15 000', '١٥٠٠٠٠', '.', '', 'Rp'])('rejects the whole invalid value: %s', text => {
    expect(parseRupiahInput(text)).toBeNull()
  })

  it('keeps zero separate from an empty field and preserves the maximum amount', () => {
    expect(parseRupiahInput('000')).toBe('0')
    expect(editRupiahInput('', 0)).toEqual({ digits: '', display: '', caret: 0 })
    expect(formatRupiahInput('999999999999')).toBe('999.999.999.999')
  })

  it('keeps the caret next to the digit being edited and removes leading zeros', () => {
    expect(editRupiahInput('1520.000', 3)).toEqual({ digits: '1520000', display: '1.520.000', caret: 4 })
    expect(editRupiahInput('000150000', 9)).toEqual({ digits: '150000', display: '150.000', caret: 7 })
    expect(editRupiahInput('50abc000', 5)).toBeNull()
  })
})
