import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createError, getHeader, type H3Event } from 'h3'
import type { Database, TransactionRow } from '../../shared/types/database'
import type { AssistantRequest } from '../../shared/types/assistant'
import { categoryCatalog } from '../../app/utils/categories'
import type { MoneyNote } from '../../app/utils/notes'
import type { SavingsState } from '../../app/utils/savings'
import type { MonthlyBudget } from '../../app/utils/budgets'
import type { Bill } from '../../app/utils/bills'
import type { AssistantPlan, DateRange } from './assistantPlan'

export type FinanceClient = SupabaseClient<Database>
interface AssistantDatabaseConfig { url: string; key: string }

export function assistantClient(url: string, key: string, token?: string): FinanceClient {
  if (!url || !key) throw createError({ statusCode: 503, statusMessage: 'Assistant database is unavailable' })
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    ...(token && { global: { headers: { Authorization: `Bearer ${token}` } } }),
  })
}

export async function assistantAccount(event: H3Event, config: AssistantDatabaseConfig) {
  const token = getHeader(event, 'authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  if (!token) throw createError({ statusCode: 401, statusMessage: 'Sign in to use the assistant' })
  const client = assistantClient(config.url, config.key, token)
  const { data, error } = await client.auth.getUser(token)
  if (error || !data.user || data.user.is_anonymous) throw createError({ statusCode: 401, statusMessage: 'Sign in to use the assistant' })
  return { client, owner: data.user.id }
}

const pageSize = 250
const maximumRows = 25_000
type AssistantNoteRow = Pick<TransactionRow, 'id' | 'type' | 'amount' | 'category_code' | 'account_code' | 'occurred_on' | 'created_at'> & Partial<Pick<TransactionRow, 'description'>>
async function readPages<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  for (let from = 0; from <= maximumRows; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1)
    if (error || !data) throw createError({ statusCode: 503, statusMessage: 'Assistant could not read finance data' })
    if (rows.length + data.length > maximumRows) throw createError({ statusCode: 422, statusMessage: 'Too many finance rows for this question' })
    rows.push(...data)
    if (data.length < pageSize) break
  }
  return rows
}

export function assistantReader(client: FinanceClient, owner: string) {
  // Telegram uses a server credential. Keep the owner predicate on every read,
  // including when the caller also has a user token and RLS applies.
  const notes = async ({ from, to }: DateRange, plan: Pick<AssistantPlan, 'type' | 'wallet' | 'amount'>, includeDescription: boolean): Promise<MoneyNote[]> => {
    let query = client.from('transactions').select(includeDescription
      ? 'id,type,amount,category_code,account_code,occurred_on,created_at,description'
      : 'id,type,amount,category_code,account_code,occurred_on,created_at')
      .eq('user_id', owner).gte('occurred_on', from).lte('occurred_on', to).order('id')
    if (plan.type) query = query.eq('type', plan.type)
    if (plan.wallet) query = query.eq('account_code', plan.wallet)
    if (plan.amount !== null) query = query.eq('amount', plan.amount)
    const rows = await readPages((start, end) => query.range(start, end).overrideTypes<AssistantNoteRow[], { merge: false }>())
    return rows.map(row => ({
      id: row.id, type: row.type, amount: row.amount, category: row.category_code, account: row.account_code,
      date: row.occurred_on, description: row.description ?? '', createdAt: row.created_at,
    }))
  }

  return {
    notes,
    async catalog() {
      const rows = await readPages((start, end) => client.from('categories').select('code,label,icon,type,archived')
        .eq('user_id', owner).eq('is_system', false).order('id').range(start, end))
      return categoryCatalog(rows.map(row => ({ id: row.code, label: row.label, icon: row.icon, type: row.type, archived: row.archived })))
    },
    async wallets() {
      const { data, error } = await client.from('wallets').select('code,opening_balance,active').eq('user_id', owner)
      if (error || !data) throw createError({ statusCode: 503, statusMessage: 'Assistant could not read wallets' })
      return data
    },
    async budgets(month: string): Promise<MonthlyBudget[]> {
      const rows = await readPages((start, end) => client.from('budgets').select('month_start,category_code,limit_amount')
        .eq('user_id', owner).eq('month_start', month + '-01').order('id').range(start, end))
      return rows.map(row => ({ month: row.month_start.slice(0, 7), category: row.category_code, limit: row.limit_amount }))
    },
    async bills({ from, to }: DateRange): Promise<Pick<Bill, 'id' | 'name' | 'amount' | 'status' | 'due_on' | 'estimated'>[]> {
      return await readPages((start, end) => client.from('bill_reminders').select('id,name,amount,status,due_on,estimated')
        .eq('user_id', owner).eq('status', 'pending').gte('due_on', from).lte('due_on', to)
        .order('due_on').order('id').range(start, end))
    },
    async movements(today: string): Promise<SavingsState['movements']> {
      const rows = await readPages((start, end) => client.from('savings_movements').select('id,goal_id,direction,amount,account_code,movement_date,created_at')
        .eq('user_id', owner).lte('movement_date', today).order('id').range(start, end))
      return rows.map(row => ({ id: row.id, goalId: row.goal_id, direction: row.direction, amount: row.amount,
        account: row.account_code, date: row.movement_date, description: '', createdAt: row.created_at }))
    },
    async goals(): Promise<SavingsState['goals']> {
      const rows = await readPages((start, end) => client.from('savings_goals').select('id,name,target,icon,deadline,reminder_day,archived,deleted,revision,created_at')
        .eq('user_id', owner).eq('deleted', false).order('id').range(start, end))
      return rows.map(row => ({ id: row.id, name: row.name, target: row.target, icon: row.icon, deadline: row.deadline ?? '',
        reminderDay: row.reminder_day, archived: row.archived, deleted: row.deleted, revision: row.revision, createdAt: row.created_at }))
    },
  }
}

export type AssistantReader = ReturnType<typeof assistantReader>

export function assistantLanguage(input: AssistantRequest) {
  return (id: string, en: string) => input.language === 'en' ? en : id
}
