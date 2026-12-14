// Parse whole rupiah strictly: never strip letters, signs or fractions into another amount.
export function parseRupiahInput(raw: string): string | null {
  const text = raw.trim().replace(/^Rp\s*/i, '')
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,00)?$/.test(text)) return null
  return text.replace(/,00$/, '').replaceAll('.', '').replace(/^0+(?=\d)/, '')
}

export function formatRupiahInput(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function reportRupiahValidity(form: HTMLFormElement): boolean {
  for (const input of form.querySelectorAll<HTMLInputElement>('.rupiah-entry input')) {
    if (!input.reportValidity()) return false
  }
  return true
}

export function editRupiahInput(raw: string, caret: number) {
  const digits = raw.replaceAll('.', '')
  if (!/^\d*$/.test(digits)) return null
  const normalized = digits.replace(/^0+(?=\d)/, '')
  const display = formatRupiahInput(normalized)
  const desired = Math.max(0, raw.slice(0, caret).replace(/\D/g, '').length - (digits.length - normalized.length))
  let position = 0
  let passed = 0
  while (position < display.length && passed < desired) {
    if (display[position] !== '.') passed++
    position++
  }
  return { digits: normalized, display, caret: position }
}
