import { createError } from 'h3'
import { assistantActions, type AssistantAction, type AssistantRequest } from '../../shared/types/assistant'
import { validNoteDate, type NoteType } from '../../app/utils/notes'
import { historyRange, historyYesterday, parseHistoryAmount } from '../../app/utils/history'

export type DateRange = { from: string; to: string }
export interface AssistantPlan {
  action: AssistantAction
  dates: DateRange
  comparison?: DateRange
  type: NoteType | ''
  wallet: string
  category: string
  target: string
  search: string
  amount: number | null
  overdue: boolean
  limit: number
}

export function parseAssistantRequest(body: unknown): AssistantRequest {
  const value = body as Partial<AssistantRequest> | null
  const question = typeof value?.question === 'string' ? value.question.trim() : ''
  if (!question || question.length > 400 || (value?.action !== undefined && !assistantActions.includes(value.action))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid assistant question' })
  }
  return {
    question,
    action: value?.action,
    language: value?.language === 'en' ? 'en' : 'id',
    timezone: typeof value?.timezone === 'string' ? value.timezone.slice(0, 64) : undefined,
  }
}

export function assistantToday(timezone = 'Asia/Jakarta', now = new Date()) {
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const
  try {
    return new Intl.DateTimeFormat('sv-SE', { ...options, timeZone: timezone }).format(now)
  } catch {
    return new Intl.DateTimeFormat('sv-SE', { ...options, timeZone: 'Asia/Jakarta' }).format(now)
  }
}

export function addDays(date: string, days: number) {
  const value = new Date(date + 'T12:00:00Z')
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function weekStart(today: string) {
  const day = new Date(today + 'T12:00:00Z').getUTCDay()
  return addDays(today, -((day + 6) % 7))
}

function inferredAction(question: string): AssistantAction | undefined {
  if (/\b(anggaran|budget)\b/i.test(question)) return 'budget'
  if (/\b(tagihan|bill|bills|jatuh tempo)\b/i.test(question)) return 'bills'
  if (/\b(target tabungan|progres|progress|dana darurat|saving goal|savings goals?)\b/i.test(question) || /(?:lagi|terkumpul|tercapai).*(?:tabungan|target)|(?:tabungan|target).*(?:lagi|terkumpul|tercapai)|lagi agar .* tercapai/i.test(question)) return 'savings'
  if (/\b(saldo|balance|balances)\b/i.test(question)) return 'wallets'
  if (/\b(bandingkan|perbandingan|kenapa|mengapa|naik|turun|selisih|dibanding|compare|versus|why|increase|decrease)\b/i.test(question)) return 'compare'
  if (/\b(terbesar|paling besar|paling mahal|largest|biggest|highest|most expensive)\b/i.test(question)) return 'largest'
  if (/\b(cari|temukan|bayar apa|search|find|paid for|transaksi mana|rp\s*\d+)\b/i.test(question)) return 'search'
  if (/\b(total|ringkas|ringkasan|pengeluaran|pemasukan|keluar|masuk|income|expenses?|spending|spent|summary)\b/i.test(question)) return 'summary'
}

export function requestsFinanceWrite(question: string) {
  return /^(?:tolong |please )?(?:catat|buat|tambah|ubah|hapus|simpan|tandai|transfer|tarik|setor|add|save|delete|create|edit|pay)\b/i.test(question)
}

export function assistantPlan(input: AssistantRequest, today: string, model?: Record<string, unknown>): AssistantPlan | undefined {
  const question = input.question.toLowerCase()
  if (requestsFinanceWrite(question)) return
  const action = input.action ?? (assistantActions.includes(model?.action as AssistantAction) ? model!.action as AssistantAction : inferredAction(question))
  if (!action) return
  const overdue = /\b(terlambat|lewat jatuh tempo|overdue)\b/.test(question) || model?.overdue === true
  const currentMonth = historyRange('this-month', today)
  const previousMonth = historyRange('last-month', today)
  const startOfWeek = weekStart(today)
  const latest = action === 'bills' ? addDays(today, 365) : today
  const all = { from: '1900-01-01', to: latest }
  const datesWritten = question.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? []
  const range = (from: unknown, to: unknown) => validNoteDate(from) && validNoteDate(to) && from <= to && to <= latest ? { from, to } : undefined
  const writtenRange = datesWritten.length ? range(datesWritten[0], datesWritten[1] ?? datesWritten[0]) : undefined
  if (datesWritten.length && !writtenRange) return
  const compareWeek = action === 'compare' && /\b(minggu ini|minggu lalu|this week|last week)\b/.test(question)
  const compareDay = action === 'compare' && /\b(hari ini|today)\b/.test(question) && /\b(kemarin|yesterday)\b/.test(question)
  let dates = action === 'search' ? all : action === 'bills' ? { from: today, to: addDays(today, 6) } : currentMonth
  if (action === 'bills' && overdue) dates = { from: all.from, to: historyYesterday(today) }
  else if (writtenRange) dates = writtenRange
  else if (/\b(semua tanggal|all time|all dates)\b/.test(question) && action !== 'budget') dates = all
  else if (action !== 'compare' && /\b(bulan lalu|bulan sebelumnya|last month)\b/.test(question)) dates = previousMonth
  else if (compareWeek || /\b(minggu ini|this week)\b/.test(question)) dates = { from: startOfWeek, to: action === 'bills' ? addDays(startOfWeek, 6) : today }
  else if (/\b(7 hari terakhir|last 7 days)\b/.test(question)) dates = { from: addDays(today, -6), to: today }
  else if (/\b(hari ini|today)\b/.test(question)) dates = { from: today, to: today }
  else if (/\b(kemarin|yesterday)\b/.test(question)) dates = { from: historyYesterday(today), to: historyYesterday(today) }
  dates = range(model?.from, model?.to) ?? dates
  const comparisonRange = range(model?.compareFrom ?? datesWritten[2], model?.compareTo ?? datesWritten[3])
  if (action === 'compare' && datesWritten.length > 2 && !comparisonRange) return
  const lastMonthThroughSameDay = {
    from: previousMonth.from,
    to: dates.from === currentMonth.from && dates.to === currentMonth.to
      ? previousMonth.to.slice(0, 8) + String(Math.min(Number(today.slice(8)), Number(previousMonth.to.slice(8)))).padStart(2, '0')
      : previousMonth.to,
  }
  const comparison = action === 'compare' ? comparisonRange ?? (compareWeek ? { from: addDays(startOfWeek, -7), to: addDays(today, -7) }
    : compareDay ? { from: historyYesterday(today), to: historyYesterday(today) } : lastMonthThroughSameDay) : undefined
  const type = model?.type === 'income' || model?.type === 'expense' ? model.type
    : /\b(pemasukan|pendapatan|income|gaji|salary)\b/.test(question) ? 'income'
    : action === 'compare' || /\b(pengeluaran|belanja|spending|expenses?)\b/.test(question) ? 'expense' : ''
  const wallet = /\b(e[ -]?wallet|dompet digital)\b/.test(question) ? 'ewallet'
    : /\b(tunai|cash)\b/.test(question) ? 'cash'
    : /\bbank\b/.test(question) ? 'bank'
    : /\b(saldo tabungan|savings balance)\b/.test(question) ? 'savings' : ''
  const currency = question.match(/\brp\s*\d+(?:[.,]\d{3})*/)?.[0]
  const amount = typeof model?.amount === 'number' && Number.isSafeInteger(model.amount) && model.amount > 0
    ? model.amount : currency ? parseHistoryAmount(currency) : null
  const search = action === 'search' ? question
    .replace(/\b(rp\s*\d+(?:[.,]\d{3})*|kemarin|yesterday|hari ini|today|bulan lalu|last month|minggu ini|this week|semua tanggal|all dates|\d{4}-\d{2}-\d{2})\b/g, ' ')
    .replace(/\b(?:cari|tolong|temukan|transaksi|transactions?|kemana|bayar|apa|saya|aku|paid|for|find|search|dari|pakai|dengan|using|with|my|di|yang|bernama|named|e[ -]?wallet|tunai|cash|bank)\b/g, ' ')
    .replace(/[?!]|[.,]+$/g, '').trim().replace(/\s+/g, ' ') : ''
  return {
    action, dates, comparison, type,
    wallet: ['cash', 'bank', 'ewallet', 'savings'].includes(String(model?.wallet)) ? String(model?.wallet) : wallet,
    category: typeof model?.category === 'string' ? model.category.slice(0, 80).trim() : '',
    target: typeof model?.target === 'string' ? model.target.slice(0, 80).trim() : '',
    search: typeof model?.search === 'string' && action === 'search' ? model.search.slice(0, 120).trim() : search,
    amount,
    overdue,
    limit: Math.min(5, Number(question.match(/\b([1-9]\d?)\s+(?:transaksi|pengeluaran|pemasukan|transactions|expenses)\b/)?.[1] ?? 5)),
  }
}

export interface AssistantModelConfig { modelUrl: string; modelKey: string; model: string }

export async function getAssistantModelPlan(input: AssistantRequest, today: string, config: AssistantModelConfig) {
  if (!config.modelUrl || !config.model) return
  try {
    const url = new URL(config.modelUrl)
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) return
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', ...(config.modelKey && { Authorization: `Bearer ${config.modelKey}` }) },
      signal: AbortSignal.timeout(5500),
      body: JSON.stringify({
        model: config.model,
        max_tokens: 300,
        messages: [
          { role: 'system', content: `You classify read-only finance questions. Today is ${today}. Return only one JSON object. Allowed action: ${assistantActions.join(', ')}. Optional fields: from, to, compareFrom, compareTo (YYYY-MM-DD), type (income or expense), wallet (cash, bank, ewallet, savings), category (name), target (name), search (description keywords only), amount (positive integer), overdue (boolean). Return {} for unrelated questions or requests to modify data. Do not answer with any figures.` },
          { role: 'user', content: input.question },
        ],
      }),
    })
    if (!response.ok) return
    const payload = await response.json() as { choices?: { message?: { content?: unknown } }[] }
    const content = payload.choices?.[0]?.message?.content
    if (typeof content !== 'string' || content.length > 3000) return
    const value: unknown = JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''))
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
  } catch { return }
}
