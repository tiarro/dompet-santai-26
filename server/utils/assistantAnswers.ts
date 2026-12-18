import type { AssistantAnswer, AssistantRequest } from '../../shared/types/assistant'
import { getAccountBalances, noteAccounts, type MoneyNote } from '../../app/utils/notes'
import { historyDateLabel, historyRange, historyTotals, filterHistory } from '../../app/utils/history'
import type { CategoryCatalog, NoteCategory } from '../../app/utils/categories'
import { formatRupiah } from '../../app/utils/currency'
import { budgetStatusLabels, summarizeBudgets } from '../../app/utils/budgets'
import { summarizeSavings } from '../../app/utils/savings'
import { billStatus } from '../../app/utils/bills'
import { translate, translateCategory } from '../../app/utils/language'
import { assistantLanguage, assistantReader, type AssistantReader, type FinanceClient } from './assistantData'
import { assistantPlan, assistantToday, getAssistantModelPlan, requestsFinanceWrite, type AssistantModelConfig, type AssistantPlan, type DateRange } from './assistantPlan'

const evidenceLimit = 5
const noNoteFilters = { type: '', wallet: '', amount: null } as const
const normalized = (text: string) => text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
function mentions(question: string, label: string) {
  const name = normalized(label)
  return name.length > 1 && ` ${normalized(question)} `.includes(` ${name} `)
}
const recentModelRequests = new Map<string, number>()

export async function answerAssistant(client: FinanceClient, owner: string, input: AssistantRequest, config: AssistantModelConfig, hideDescriptions = false) {
  const today = assistantToday(input.timezone)
  let model: Record<string, unknown> | undefined
  if (config.modelUrl && config.model && !input.action && !hideDescriptions && !requestsFinanceWrite(input.question)) {
    const now = Date.now()
    for (const [id, time] of recentModelRequests) if (now - time >= 3000) recentModelRequests.delete(id)
    if (!recentModelRequests.has(owner) && recentModelRequests.size < 500) {
      recentModelRequests.set(owner, now)
      model = await getAssistantModelPlan(input, today, config)
    }
  }
  return buildAssistantAnswer(assistantReader(client, owner), input, today, assistantPlan(input, today, model), hideDescriptions)
}

export async function buildAssistantAnswer(reader: AssistantReader, input: AssistantRequest, today: string, plan?: AssistantPlan, hideDescriptions = false): Promise<AssistantAnswer> {
  const language = input.language ?? 'id'
  const say = assistantLanguage(input)
  const locale = language === 'en' ? 'en-GB' : 'id-ID'
  const date = (value: string) => historyDateLabel(value, locale)
  const period = (range: DateRange) => range.from === range.to ? date(range.from)
    : range.from === '1900-01-01' ? say(`Sampai ${date(range.to)}`, `Through ${date(range.to)}`)
    : `${date(range.from)} – ${date(range.to)}`
  const categoryName = (category?: NoteCategory) => translateCategory(language, category)
  const walletLabel = (code: string) => translate(language, noteAccounts.find(wallet => wallet.id === code)?.label ?? code)
  const noMatches = say('Belum ada data yang cocok.', 'No matching data yet.')
  const history = { path: '/riwayat', label: say('Buka Riwayat', 'Open History') } as const
  const home = { path: '/', label: say('Buka Beranda', 'Open Home') } as const
  if (requestsFinanceWrite(input.question)) return {
    title: say('Asisten baca-saja', 'Read-only assistant'),
    detail: say('Untuk membuat atau mengubah catatan, gunakan formulir di Dompet Santai.', 'Use the Dompet Santai form to create or change entries.'),
    source: home,
  }
  if (!plan) return {
    title: say('Pilih pertanyaan keuangan', 'Try a finance question'),
    detail: say('Coba salah satu pertanyaan contoh tentang transaksi, saldo, anggaran, tagihan, atau target tabungan.', 'Try one of the examples about transactions, balances, budgets, bills, or savings goals.'),
  }

  if (plan.action === 'wallets') {
    const [notes, wallets, transfers] = await Promise.all([
      reader.notes(historyRange('all', today), noNoteFilters, false), reader.wallets(), reader.movements(today),
    ])
    const openings = Object.fromEntries(wallets.map(wallet => [wallet.code, wallet.opening_balance]))
    const balances = getAccountBalances(notes, today, transfers, openings)
    const requested = noteAccounts.filter(wallet => wallet.id === plan.wallet || mentions(input.question, wallet.label)
      || mentions(input.question, translate('en', wallet.label)))
    const displayed = requested.length ? requested : noteAccounts.filter(wallet => wallet.id === 'cash' || wallet.id === 'savings'
      || wallets.some(row => row.code === wallet.id && row.active) || !!balances[wallet.id])
    return {
      title: say('Saldo dompet', 'Wallet balances'), detail: say(`Saldo per ${date(today)}`, `Balances as of ${date(today)}`),
      metrics: requested.length ? undefined : [{ label: say('Saldo nyata', 'Actual balance'), value: formatRupiah(Object.values(balances).reduce((total, amount) => total + amount, 0)) }],
      items: displayed.map(wallet => ({ label: walletLabel(wallet.id), detail: '', value: formatRupiah(balances[wallet.id] ?? 0) })), source: home,
    }
  }

  if (plan.action === 'bills') {
    const bills = await reader.bills(plan.dates)
    return {
      title: plan.overdue ? say('Tagihan terlambat', 'Overdue bills') : say('Tagihan belum lunas', 'Unpaid bills'),
      detail: bills.length ? period(plan.dates) : `${period(plan.dates)} · ${noMatches}`,
      count: bills.length,
      items: bills.slice(0, evidenceLimit).map(bill => ({
        label: bill.name,
        detail: `${date(bill.due_on)} · ${translate(language, billStatus(bill, today, locale).label)}`,
        value: `${bill.estimated ? '≈ ' : ''}${formatRupiah(bill.amount)}`,
      })), source: home,
    }
  }

  if (plan.action === 'savings') {
    const [goals, movements] = await Promise.all([reader.goals(), reader.movements(today)])
    const all = summarizeSavings({ version: 1, goals, movements }, today).goals
    const matches = all.filter(goal => plan.target ? normalized(goal.name).includes(normalized(plan.target)) : mentions(input.question, goal.name))
    const selected = matches.length || plan.target ? matches : all.filter(goal => !goal.archived)
    return {
      title: say('Progres target tabungan', 'Savings goal progress'),
      detail: selected.length ? say(`Posisi per ${date(today)}`, `Progress as of ${date(today)}`) : noMatches,
      count: selected.length,
      items: selected.slice(0, evidenceLimit).map(goal => ({
        label: goal.name,
        detail: [say(`${formatRupiah(goal.balance)} dari ${formatRupiah(goal.target)} · ${goal.progress}%`, `${formatRupiah(goal.balance)} of ${formatRupiah(goal.target)} · ${goal.progress}%`), goal.deadline ? date(goal.deadline) : ''].filter(Boolean).join(' · '),
        value: goal.complete ? say('Tercapai', 'Reached') : say(`Sisa ${formatRupiah(goal.remaining)}`, `${formatRupiah(goal.remaining)} left`),
      })), source: { path: '/tabungan', label: say('Buka Tabungan', 'Open Savings') },
    }
  }

  const catalog = await reader.catalog()
  const categoryQuery = plan.category || input.question
  const categoryMatches = (['expense', 'income'] as const).flatMap(type => catalog[type].filter(category => {
    if (plan.type && plan.type !== type) return false
    return mentions(categoryQuery, category.label) || mentions(categoryQuery, categoryName(category))
      || (category.id === 'food' && /\b(makan|minum|food)\b/i.test(categoryQuery))
      || (category.id === 'transport' && /\b(transport|transportasi|transportation)\b/i.test(categoryQuery))
  }).map(category => ({ type, category })))
  if (plan.category && !categoryMatches.length) return { title: say('Kategori belum ditemukan', 'Category not found'), detail: noMatches, source: history }

  if (plan.action === 'budget') {
    const month = plan.dates.from.slice(0, 7)
    const lastDay = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10)
    const dates = { from: `${month}-01`, to: lastDay < today ? lastDay : today }
    const [budgets, notes] = await Promise.all([reader.budgets(month), reader.notes(dates, { ...noNoteFilters, type: 'expense' }, false)])
    const summary = summarizeBudgets(budgets, notes, month, today, catalog)
    const rows = summary.allocated.filter(row => !categoryMatches.length || categoryMatches.some(match => match.category.id === row.id))
    return {
      title: say('Kondisi anggaran', 'Budget status'), detail: rows.length ? period(dates) : `${period(dates)} · ${noMatches}`,
      count: rows.length,
      items: rows.slice(0, evidenceLimit).map(row => ({
        label: categoryName(row),
        detail: `${say('Terpakai', 'Spent')} ${formatRupiah(row.spent)} / ${formatRupiah(row.limit)} · ${row.status ? translate(language, budgetStatusLabels[row.status]) : ''}`,
        value: row.remaining < 0 ? say(`Lebih ${formatRupiah(-row.remaining)}`, `${formatRupiah(-row.remaining)} over`) : say(`Sisa ${formatRupiah(row.remaining)}`, `${formatRupiah(row.remaining)} left`),
      })), source: { path: '/anggaran', label: say('Buka Anggaran', 'Open Budgets') },
    }
  }

  const categoryText = [...new Set(categoryMatches.map(match => categoryName(match.category)))].join(', ')
  const scope = [period(plan.dates), categoryText, plan.wallet ? walletLabel(plan.wallet) : ''].filter(Boolean).join(' · ')
  const categoryFiltered = (notes: MoneyNote[]) => notes.filter(note => !categoryMatches.length
    || categoryMatches.some(match => match.type === note.type && match.category.id === note.category))
  const evidence = (notes: MoneyNote[]) => notes.slice(0, plan.limit).map(note => {
    const category = categoryName(catalog[note.type].find(item => item.id === note.category))
    return {
      label: (!hideDescriptions && note.description.trim()) || category,
      detail: `${date(note.date)} · ${walletLabel(note.account)}`,
      value: `${note.type === 'expense' ? '−' : '+'}${formatRupiah(note.amount)}`,
    }
  })
  const most = (notes: MoneyNote[]) => [...notes].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  const [current, previous] = await Promise.all([
    reader.notes(plan.dates, plan, !hideDescriptions || plan.action === 'search'),
    plan.comparison ? reader.notes(plan.comparison, plan, false) : Promise.resolve([]),
  ])
  const notes = categoryFiltered(current)
  const byCategory = (records: MoneyNote[]) => {
    const amounts = new Map<string, { label: string; amount: number; type: MoneyNote['type'] }>()
    for (const record of records) {
      const key = `${record.type}:${record.category}`
      const entry = amounts.get(key)
      if (entry) entry.amount += record.amount
      else amounts.set(key, { label: categoryName(catalog[record.type].find(item => item.id === record.category)), amount: record.amount, type: record.type })
    }
    return amounts
  }

  if (plan.action === 'compare' && plan.comparison) {
    const baseline = categoryFiltered(previous)
    const field = plan.type === 'income' ? 'income' : 'expense'
    const currentTotal = historyTotals(notes)[field]
    const previousTotal = historyTotals(baseline)[field]
    const delta = currentTotal - previousTotal
    const signedDelta = `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${formatRupiah(Math.abs(delta))}`
    const currentCategories = byCategory(notes.filter(note => note.type === field))
    const previousCategories = byCategory(baseline.filter(note => note.type === field))
    const changes = [...new Set([...currentCategories.keys(), ...previousCategories.keys()])].map(key => ({
      label: currentCategories.get(key)?.label ?? previousCategories.get(key)?.label,
      difference: (currentCategories.get(key)?.amount ?? 0) - (previousCategories.get(key)?.amount ?? 0),
    })).filter(change => Math.sign(change.difference) === Math.sign(delta)).sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))
    const driver = delta && (currentCategories.size > 1 || previousCategories.size > 1) ? changes[0] : undefined
    const driverText = driver ? say(` · Perubahan terbesar di ${driver.label} (${formatRupiah(Math.abs(driver.difference))}).`, ` · Largest change in ${driver.label} (${formatRupiah(Math.abs(driver.difference))}).`) : ''
    return {
      title: field === 'income' ? say('Perbandingan pemasukan', 'Income comparison') : say('Perbandingan pengeluaran', 'Expense comparison'),
      detail: baseline.length ? `${scope} · ${say('dibandingkan dengan', 'compared with')} ${period(plan.comparison)}${driverText}`
        : `${scope} · ${say('Periode pembanding belum memiliki catatan yang cocok.', 'There are no matching entries in the comparison period.')}`,
      metrics: [
        { label: period(plan.dates), value: formatRupiah(currentTotal) },
        { label: period(plan.comparison), value: formatRupiah(previousTotal) },
        { label: say('Selisih', 'Difference'), value: signedDelta },
      ],
      items: evidence(most(notes.filter(note => note.type === field))), source: history,
    }
  }

  if (plan.action === 'search' || plan.action === 'largest') {
    const search = plan.action === 'search'
    const matched = search ? filterHistory(notes, { ...plan.dates, query: plan.search, type: '', account: '', category: '' }, catalog, today) : most(notes)
    return {
      title: search ? say('Hasil pencarian transaksi', 'Transaction search results') : say('Transaksi terbesar', 'Largest transactions'),
      detail: matched.length ? scope : `${scope} · ${noMatches}`,
      count: matched.length, items: evidence(matched), source: history,
    }
  }

  const total = historyTotals(notes)
  const breakdown = /\b(per kategori|by category)\b/i.test(input.question) ? [...byCategory(notes).values()].sort((a, b) => b.amount - a.amount) : undefined
  return {
    title: say('Ringkasan transaksi', 'Transaction summary'), detail: notes.length ? scope : `${scope} · ${noMatches}`,
    metrics: [
      ...(plan.type !== 'expense' ? [{ label: say('Pemasukan', 'Income'), value: formatRupiah(total.income) }] : []),
      ...(plan.type !== 'income' ? [{ label: say('Pengeluaran', 'Expenses'), value: formatRupiah(total.expense) }] : []),
    ],
    count: breakdown?.length ?? notes.length,
    items: breakdown ? breakdown.slice(0, plan.limit).map(row => ({
      label: row.label, detail: row.type === 'income' ? say('Pemasukan', 'Income') : say('Pengeluaran', 'Expenses'), value: formatRupiah(row.amount),
    })) : evidence(most(notes)),
    source: history,
  }
}
