const byId = id => document.getElementById(id)
const fields = Object.fromEntries([
  'query', 'period', 'from', 'to', 'type', 'account', 'category', 'minimum', 'maximum',
].map(id => [id, byId(id)]))

const accounts = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-Wallet', savings: 'Tabungan' }
const types = { expense: 'Pengeluaran', income: 'Pemasukan' }
const categories = {
  expense: { food: 'Makan & Minum', transport: 'Transportasi', shopping: 'Belanja', bills: 'Tagihan', entertainment: 'Hiburan', other: 'Lainnya' },
  income: { salary: 'Gaji', bonus: 'Bonus', business: 'Usaha', other: 'Lainnya' },
}

const numberFormat = new Intl.NumberFormat('id-ID')
const fullDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
const today = new Date()
const year = today.getFullYear()
const month = today.getMonth()
const day = today.getDate()
const dateAt = (dayOfMonth, offset = 0) => new Date(year, month + offset, dayOfMonth, 12)
const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const todayKey = dateKey(today)
const yesterdayKey = dateKey(dateAt(day - 1))
const monthKey = dateKey(dateAt(1))
const previousMonthKey = dateKey(dateAt(1, -1))
const dateFromKey = key => new Date(`${key}T12:00:00`)
const dateLabel = key => key ? fullDate.format(dateFromKey(key)) : '…'
const rupiah = amount => `Rp${numberFormat.format(amount)}`
function formatAmount(value) {
  const digits = value.replace(/\D/g, '')
  return digits ? numberFormat.format(BigInt(digits)) : ''
}

// Demo records stay in the browser. The example on the first day of the month
// still has current-month results and a transaction dated yesterday to search for.
const notes = [
  [dateAt(day), 'expense', 'food', 'ewallet', 85000, 'Makan siang bersama tim'],
  [dateAt(day - 1), 'expense', 'shopping', 'ewallet', 85000, 'Belanja kebutuhan rumah'],
  [dateAt(Math.max(day - 2, 1)), 'expense', 'transport', 'ewallet', 68000, 'Transportasi ke kantor'],
  [dateAt(Math.max(day - 3, 1)), 'expense', 'entertainment', 'ewallet', 115000, 'Tiket nonton akhir pekan'],
  [dateAt(Math.max(day - 4, 1)), 'expense', 'food', 'cash', 32000, 'Sarapan'],
  [dateAt(Math.max(day - 5, 1)), 'expense', 'bills', 'bank', 259000, 'Internet rumah'],
  [dateAt(Math.max(day - 6, 1)), 'income', 'salary', 'bank', 5500000, 'Gaji bulanan'],
  [dateAt(Math.max(day - 7, 1)), 'income', 'business', 'savings', 350000, 'Pesanan ilustrasi'],
  [dateAt(24, -1), 'expense', 'shopping', 'bank', 185000, 'Peralatan kerja'],
  [dateAt(16, -1), 'expense', 'food', 'ewallet', 56000, 'Makan malam'],
  [dateAt(12, -1), 'income', 'bonus', 'bank', 500000, 'Bonus proyek'],
].map(([date, type, category, account, amount, description]) => ({
  date, key: dateKey(date), type, category, account, amount, description,
})).sort((a, b) => b.key.localeCompare(a.key))

const sheet = byId('filter-sheet')
const filterToggle = byId('filter-toggle')
const advancedFilters = byId('advanced-filters')
const inlineFilters = byId('inline-filters')
const mobile = window.matchMedia('(width < 641px)')
const desktop = window.matchMedia('(width >= 1024px)')
let inlineOpen = false
let results = []

function setDefaultDates() {
  fields.from.value = monthKey
  fields.to.value = todayKey
}

function updateCategories() {
  const current = fields.category.value
  const selectedType = fields.type.value
  const options = [new Option('Semua kategori', '')]
  for (const [type, items] of Object.entries(categories)) {
    if (selectedType && selectedType !== type) continue
    for (const [key, label] of Object.entries(items)) {
      options.push(new Option(selectedType ? label : `${label} (${types[type]})`, `${type}:${key}`))
    }
  }
  fields.category.replaceChildren(...options)
  fields.category.value = options.some(option => option.value === current) ? current : ''
}

function syncFilterLayout() {
  const destination = mobile.matches ? byId('sheet-filters') : inlineFilters
  if (!mobile.matches && sheet.open) sheet.close()
  if (advancedFilters.parentElement !== destination) destination.append(advancedFilters)
  inlineFilters.classList.toggle('is-open', inlineOpen)
  filterToggle.setAttribute('aria-controls', mobile.matches ? sheet.id : advancedFilters.id)
  const isExpanded = mobile.matches ? sheet.open : desktop.matches || inlineOpen
  filterToggle.setAttribute('aria-expanded', String(isExpanded))
}

function searchMatches(note, query) {
  const keywords = query.toLocaleLowerCase('id-ID').replace(/hari ini/g, 'hari-ini').trim().split(/\s+/).filter(Boolean)
  const searchable = [note.description, categories[note.type][note.category], accounts[note.account], types[note.type], fullDate.format(note.date), note.key].join(' ').toLocaleLowerCase('id-ID')
  return keywords.every(part => {
    if (part === 'kemarin') return note.key === yesterdayKey
    if (part === 'hari-ini') return note.key === todayKey
    const amount = /^(?:rp)?(\d[\d.]*)$/.exec(part)
    return searchable.includes(part) || (amount && Number(amount[1].replaceAll('.', '')) === note.amount)
  })
}

function updateChips(state) {
  const chips = []
  if (state.query.trim()) chips.push([`Cari: ${state.query.trim()}`, ['query']])
  if (state.period !== 'current') {
    const period = state.period === 'custom' ? `${dateLabel(state.from)} – ${dateLabel(state.to)}` : fields.period.selectedOptions[0].text
    chips.push([period, ['period']])
  }
  if (state.type) chips.push([types[state.type], ['type']])
  if (state.account) chips.push([accounts[state.account], ['account']])
  if (state.category) chips.push([fields.category.selectedOptions[0].text, ['category']])
  if (state.minimum || state.maximum) {
    const minimum = state.minimum ? `Rp${state.minimum}` : ''
    const maximum = state.maximum ? `Rp${state.maximum}` : ''
    const label = minimum && maximum ? `${minimum}–${maximum}` : minimum ? `Mulai ${minimum}` : `Hingga ${maximum}`
    chips.push([label, ['minimum', 'maximum']])
  }

  const group = byId('chips')
  group.replaceChildren(...chips.map(([label, keys]) => {
    const button = byId('chip-template').content.firstElementChild.cloneNode(true)
    button.firstElementChild.textContent = label
    button.setAttribute('aria-label', `Hapus filter ${label}`)
    button.addEventListener('click', () => {
      for (const key of keys) fields[key].value = key === 'period' ? 'current' : ''
      updateCategories()
      render()
      const focusTarget = group.querySelector('button') ?? fields.query
      focusTarget.focus()
    })
    return button
  }))
  byId('active-filters').hidden = chips.length === 0

  const count = [state.type, state.account, state.category, state.minimum || state.maximum].filter(Boolean).length
  byId('filter-count').textContent = count
  byId('filter-count').hidden = count === 0
}

function showError(id, message, relatedFields) {
  const error = byId(id)
  error.textContent = message
  error.hidden = !message
  for (const field of relatedFields) field.setAttribute('aria-invalid', String(Boolean(message)))
}

function render() {
  const state = Object.fromEntries(Object.entries(fields).map(([id, field]) => [id, field.value]))
  state.minimum = formatAmount(state.minimum)
  state.maximum = formatAmount(state.maximum)
  const custom = state.period === 'custom'
  const badDates = custom && (!state.from || !state.to || state.from > state.to || state.to > todayKey || state.from < '1900-01-01')
  const minimum = state.minimum ? Number(state.minimum.replaceAll('.', '')) : 0
  const maximum = state.maximum ? Number(state.maximum.replaceAll('.', '')) : Number.MAX_SAFE_INTEGER
  const badAmounts = !Number.isSafeInteger(minimum) || !Number.isSafeInteger(maximum) || minimum > maximum
  byId('date-range').hidden = !custom
  showError('date-error', badDates ? 'Pilih rentang yang berurutan hingga hari ini.' : '', [fields.from, fields.to])
  showError('amount-error', badAmounts ? 'Nominal minimum harus lebih kecil atau sama dengan maksimum.' : '', [fields.minimum, fields.maximum])

  results = badDates || badAmounts ? [] : notes.filter(note => {
    if (state.period === 'current' && note.key < monthKey) return false
    if (state.period === 'previous' && (note.key < previousMonthKey || note.key >= monthKey)) return false
    if (custom && (note.key < state.from || note.key > state.to)) return false
    if (state.type && state.type !== note.type) return false
    if (state.account && state.account !== note.account) return false
    if (state.category && state.category !== `${note.type}:${note.category}`) return false
    return note.amount >= minimum && note.amount <= maximum && searchMatches(note, state.query)
  })

  updateChips(state)
  byId('result-count').textContent = `${results.length} transaksi cocok`
  byId('view-results').textContent = `Lihat ${results.length} transaksi`
  byId('view-results').disabled = badAmounts
  byId('csv-download').disabled = results.length === 0
  const empty = byId('empty-results')
  empty.hidden = results.length > 0
  empty.textContent = badDates || badAmounts ? 'Periksa kembali rentang filter.' : 'Belum ada transaksi yang cocok. Ubah atau reset filter untuk melihat hasil lain.'
  byId('transactions').replaceChildren(...results.map(note => {
    const row = byId('transaction-template').content.firstElementChild.cloneNode(true)
    row.querySelector('.transaction-icon').textContent = note.type === 'income' ? '↙' : '↗'
    row.querySelector('.transaction-info strong').textContent = note.description
    row.querySelector('.transaction-info small').textContent = `${categories[note.type][note.category]} · ${accounts[note.account]}`
    row.querySelector('.transaction-value strong').textContent = `${note.type === 'income' ? '+' : '−'}${rupiah(note.amount)}`
    const time = row.querySelector('time')
    time.dateTime = note.key
    time.textContent = shortDate.format(note.date)
    return row
  }))
}

for (const [key, field] of Object.entries(fields)) {
  const typing = ['query', 'minimum', 'maximum'].includes(key)
  field.addEventListener(typing ? 'input' : 'change', () => {
    if (key === 'type') updateCategories()
    render()
  })
}

for (const field of [fields.minimum, fields.maximum]) {
  field.addEventListener('beforeinput', event => {
    if (event.data && !/^[\d.]+$/.test(event.data)) event.preventDefault()
  })
  field.addEventListener('blur', () => {
    field.value = formatAmount(field.value)
  })
}

function resetFilters() {
  for (const field of Object.values(fields)) field.value = ''
  fields.period.value = 'current'
  setDefaultDates()
  updateCategories()
  render()
}

byId('filter-form').addEventListener('submit', event => event.preventDefault())
byId('reset-filters').addEventListener('click', () => {
  resetFilters()
  fields.query.focus()
})
byId('sheet-reset').addEventListener('click', resetFilters)

filterToggle.addEventListener('click', () => {
  if (mobile.matches) sheet.showModal()
  else inlineOpen = !inlineOpen
  syncFilterLayout()
})
byId('close-sheet').addEventListener('click', () => sheet.close())
byId('view-results').addEventListener('click', () => sheet.close())
sheet.addEventListener('close', syncFilterLayout)
mobile.addEventListener('change', syncFilterLayout)
desktop.addEventListener('change', syncFilterLayout)

byId('theme-toggle').addEventListener('click', event => {
  const dark = document.documentElement.dataset.theme !== 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  event.currentTarget.setAttribute('aria-pressed', String(dark))
  event.currentTarget.textContent = dark ? 'Mode terang' : 'Mode gelap'
})

byId('csv-download').addEventListener('click', () => {
  const rows = [['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Nominal', 'Keterangan'], ...results.map(note => [
    note.key, types[note.type], categories[note.type][note.category], accounts[note.account], note.amount, note.description,
  ])]
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fields.period.value === 'all' ? 'contoh-transaksi-semua-tanggal.csv' : 'contoh-transaksi-dompet-santai.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})

fields.from.max = todayKey
fields.to.max = todayKey
setDefaultDates()
updateCategories()
syncFilterLayout()
render()
