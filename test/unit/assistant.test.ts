import { afterEach, describe, expect, it, vi } from 'vitest'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { createEvent } from 'h3'
import { assistantPlan, assistantToday, getAssistantModelPlan, parseAssistantRequest } from '../../server/utils/assistantPlan'
import { buildAssistantAnswer } from '../../server/utils/assistantAnswers'
import { assistantAccount, assistantReader, type AssistantReader } from '../../server/utils/assistantData'
import { telegramGateway, telegramUserId } from '../../server/utils/assistantTelegram'
import { categoryCatalog } from '../../app/utils/categories'
import { formatRupiah } from '../../app/utils/currency'
import type { MoneyNote } from '../../app/utils/notes'
import type { AssistantRequest } from '../../shared/types/assistant'

const today = '2026-12-18'
const owner = '11111111-1111-4111-8111-111111111111'
const otherOwner = '22222222-2222-4222-8222-222222222222'
const catalog = categoryCatalog()
const note = (id: string, date: string, amount: number, category: string, account: string, description: string, type: MoneyNote['type'] = 'expense'): MoneyNote => ({
  id, date, amount, category, account, description, type, createdAt: `${date}T12:00:00Z`,
})
const records = [
  note('lunch', '2026-12-17', 85000, 'food', 'ewallet', 'Makan siang'),
  note('bus', '2026-12-18', 40000, 'transport', 'cash', 'Bus'),
  note('pay', '2026-12-10', 1000000, 'salary', 'bank', 'Gaji', 'income'),
  note('old-food', '2026-11-06', 50000, 'food', 'cash', 'Makan bersama'),
  note('old-after-day', '2026-11-23', 60000, 'food', 'cash', 'Di luar periode pembanding'),
  note('future', '2026-12-20', 250000, 'food', 'cash', 'Masa depan'),
]

function testReader(): AssistantReader {
  return {
    notes: vi.fn<AssistantReader['notes']>(async (dates, filters, includeDescription) => records.filter(record => record.date >= dates.from && record.date <= dates.to
      && (!filters.wallet || record.account === filters.wallet) && (!filters.type || record.type === filters.type)
      && (filters.amount === null || record.amount === filters.amount))
      .map(record => includeDescription ? record : { ...record, description: '' })),
    catalog: vi.fn(async () => catalog),
    wallets: vi.fn(async () => [{ code: 'cash', opening_balance: 500000, active: true }, { code: 'ewallet', opening_balance: 200000, active: true }]),
    budgets: vi.fn(async () => [{ month: '2026-12', category: 'food', limit: 100000 }]),
    bills: vi.fn<AssistantReader['bills']>(async () => [
      { id: 'bill', name: 'Internet', amount: 150000, status: 'pending', due_on: today, estimated: true },
    ]),
    movements: vi.fn<AssistantReader['movements']>(async () => [
      { id: 'move1', goalId: 'emergency', direction: 'deposit', amount: 75000, account: 'cash', date: today, description: '', createdAt: `${today}T10:00:00Z` },
      { id: 'move2', goalId: 'emergency', direction: 'withdraw', amount: 5000, account: 'bank', date: today, description: '', createdAt: `${today}T11:00:00Z` },
    ]),
    goals: vi.fn(async () => [{ id: 'emergency', name: 'Dana Darurat', target: 200000, icon: 'shield', deadline: '2027-02-01', reminderDay: 1,
      archived: false, deleted: false, revision: 1, createdAt: '2026-01-01T12:00:00Z' }]),
  }
}

const input = (question: string): AssistantRequest => ({ question, language: 'id' })
function answer(question: string, reader = testReader(), hideDescriptions = false) {
  const request = input(question)
  return buildAssistantAnswer(reader, request, today, assistantPlan(request, today), hideDescriptions)
}

afterEach(() => vi.unstubAllGlobals())

describe('assistant finance answers', () => {
  it('summarizes a category without counting future expenses or savings movements', async () => {
    const reader = testReader()
    const result = await answer('Berapa pengeluaran makan bulan ini?', reader)
    expect(result.metrics).toEqual([{ label: 'Pengeluaran', value: formatRupiah(85000) }])
    expect(result.items?.[0]?.label).toBe('Makan siang')
    expect(reader.movements).not.toHaveBeenCalled()
    const breakdown = await answer('Ringkas pengeluaran per kategori bulan ini')
    expect(breakdown.items?.map(item => [item.label, item.value])).toEqual([
      ['Makan & Minum', formatRupiah(85000)], ['Transportasi', formatRupiah(40000)],
    ])
  })

  it('compares the same number of calendar days and shows source transactions', async () => {
    const request = input('Kenapa pengeluaran makan bulan ini naik?')
    const plan = assistantPlan(request, today)
    expect(plan?.comparison).toEqual({ from: '2026-11-01', to: '2026-11-18' })
    expect((await buildAssistantAnswer(testReader(), request, today, plan)).metrics?.at(-1)?.value).toBe('+' + formatRupiah(35000))
    expect(assistantPlan(input('Bandingkan pengeluaran minggu ini dan minggu lalu'), today)?.comparison).toEqual({ from: '2026-12-07', to: '2026-12-11' })
    expect(assistantPlan(input('Bandingkan pengeluaran bulan ini'), '2026-03-31')?.comparison?.to).toBe('2026-02-28')
  })

  it('orders the largest records by amount and respects an explicit number of results', async () => {
    expect((await answer('Apa 2 transaksi terbesar bulan ini?')).items?.map(item => item.label)).toEqual(['Gaji', 'Makan siang'])
  })

  it('finds the exact amount, day and wallet and redacts descriptions for Telegram', async () => {
    const prompt = 'Kemarin bayar apa Rp85.000 dari E-Wallet?'
    expect((await answer(prompt)).items).toEqual([{ label: 'Makan siang', detail: '17 Desember 2026 · E-Wallet', value: '−' + formatRupiah(85000) }])
    expect((await answer(prompt, testReader(), true)).items?.[0]?.label).toBe('Makan & Minum')
    expect((await answer('Cari transaksi yang bernama bus')).items?.[0]?.label).toBe('Bus')
  })

  it('moves savings transfers between balances and handles multiple requested wallets', async () => {
    const result = await answer('Sisa saldo Tunai dan E-Wallet berapa?')
    expect(result.items).toEqual([
      { label: 'Tunai', detail: '', value: formatRupiah(275000) },
      { label: 'E-Wallet', detail: '', value: formatRupiah(115000) },
    ])
    const all = await answer('Berapa saldo setiap dompet?')
    expect(all.items?.find(item => item.label === 'Tabungan')?.value).toBe(formatRupiah(70000))
  })

  it('shows actual and remaining budget amounts for the requested category', async () => {
    const result = await answer('Berapa sisa anggaran makan?')
    expect(result.items?.[0]).toMatchObject({ label: 'Makan & Minum', value: 'Sisa ' + formatRupiah(15000) })
    expect(result.items?.[0]?.detail).toContain('Mendekati batas')
  })

  it('reads pending bills within the requested week and marks estimated amounts', async () => {
    const reader = testReader()
    const result = await answer('Tagihan apa yang jatuh tempo minggu ini?', reader)
    expect(reader.bills).toHaveBeenCalledWith({ from: '2026-12-14', to: '2026-12-20' })
    expect(result.items?.[0]).toEqual({ label: 'Internet', detail: '18 Desember 2026 · Hari ini', value: '≈ ' + formatRupiah(150000) })
  })

  it('reports remaining savings after withdrawals and includes goal deadlines', async () => {
    const result = await answer('Berapa lagi agar Dana Darurat tercapai?')
    expect(result.items?.[0]).toMatchObject({ label: 'Dana Darurat', value: 'Sisa ' + formatRupiah(130000) })
    expect(result.items?.[0]?.detail).toContain('1 Februari 2027')
    expect(result.items?.[0]?.detail).toContain('35%')
  })

  it('rejects unsupported writes, invalid dates and unrelated requests without reading records', async () => {
    const reader = testReader()
    expect((await answer('Catat pengeluaran makan Rp85000', reader)).title).toBe('Asisten baca-saja')
    expect((await answer('Apa kabar?', reader)).source).toBeUndefined()
    expect((await answer('Ringkas pengeluaran 2026-02-30', reader)).source).toBeUndefined()
    expect(reader.notes).not.toHaveBeenCalled()
    expect(() => parseAssistantRequest({ question: 'test', action: 'delete' })).toThrow()
    expect(assistantToday('Asia/Jakarta', new Date('2026-12-18T19:00:00Z'))).toBe('2026-12-19')
  })
})

const project = { url: 'https://example.supabase.co', key: 'test-public-key', secretKey: 'test-private-key' }
function event(token?: string) {
  const req = new IncomingMessage(new Socket())
  req.url = `/api/assistant/ask?owner=${otherOwner}`
  req.headers = token ? { authorization: `Bearer ${token}`, 'x-user-id': otherOwner } : {}
  return createEvent(req, new ServerResponse(req))
}

describe('assistant API boundaries', () => {
  it('verifies the bearer token and supplies the verified owner to paginated database reads', async () => {
    const api = vi.fn(async (resource: URL | RequestInfo, options?: RequestInit) => {
      const url = new URL(String(resource))
      expect(new Headers(options?.headers).get('authorization')).toBe('Bearer user-session')
      if (url.pathname === '/auth/v1/user') return Response.json({ id: owner, aud: 'authenticated', app_metadata: {}, user_metadata: {} })
      expect(url.pathname).toBe('/rest/v1/transactions')
      expect(url.searchParams.get('user_id')).toBe('eq.' + owner)
      expect(url.searchParams.get('select')).not.toMatch(/receipt|description/)
      const offset = Number(url.searchParams.get('offset'))
      return Response.json(Array.from({ length: offset === 0 ? 250 : 1 }, (_, index) => ({
        id: String(offset + index), type: 'expense', amount: 1000, category_code: 'food', account_code: 'cash', occurred_on: today, created_at: `${today}T10:00:00Z`,
      })))
    })
    vi.stubGlobal('fetch', api)
    await expect(assistantAccount(event(), project)).rejects.toMatchObject({ statusCode: 401 })
    expect(api).not.toHaveBeenCalled()
    const { client, owner: verified } = await assistantAccount(event('user-session'), project)
    const rows = await assistantReader(client, verified).notes({ from: today, to: today }, { type: '', wallet: '', amount: null }, false)
    expect(rows).toHaveLength(251)
    expect(rows[250]?.id).toBe('250')
    expect(api).toHaveBeenCalledTimes(3)
  })

  it('uses only the question for model inference and can fall back when the provider fails', async () => {
    const config = { modelUrl: 'https://provider.example/v1/chat/completions', modelKey: 'test-ai-key', model: 'test-model' }
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ choices: [{ message: { content: '{"action":"summary","amount":123}' } }] }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
    vi.stubGlobal('fetch', fetcher)
    expect(await getAssistantModelPlan(input('Ringkas pengeluaran'), today, config)).toEqual({ action: 'summary', amount: 123 })
    expect(JSON.parse(fetcher.mock.calls[0]![1].body).messages[1].content).toBe('Ringkas pengeluaran')
    expect(await getAssistantModelPlan(input('Ringkas pengeluaran'), today, config)).toBeUndefined()
    expect(assistantPlan(input('Ringkas pengeluaran'), today)?.action).toBe('summary')
  })

  it('rejects unconfigured Telegram and wrong credentials and accepts safe Telegram IDs', () => {
    const config = { telegramBot: 'DompetDemoBot', telegramGatewayKey: 'long-gateway-key-used-only-in-tests' }
    expect(() => telegramGateway(event('bad'), project.url, project.secretKey, config)).toThrow('Invalid Telegram gateway credentials')
    expect(() => telegramGateway(event(), project.url, '', config)).toThrow('Telegram integration is unavailable')
    expect(telegramUserId(123456789)).toBe('123456789')
    expect(() => telegramUserId('user-123')).toThrow('Invalid Telegram account ID')
  })
})
