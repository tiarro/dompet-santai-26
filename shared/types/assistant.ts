export const assistantActions = ['summary', 'compare', 'largest', 'search', 'wallets', 'budget', 'bills', 'savings'] as const
export type AssistantAction = typeof assistantActions[number]

export interface AssistantRequest {
  question: string
  action?: AssistantAction
  language?: 'id' | 'en'
  timezone?: string
}

export interface AssistantAnswer {
  title: string
  detail: string
  metrics?: { label: string; value: string }[]
  items?: { label: string; detail: string; value: string }[]
  count?: number
  source?: { label: string; path: '/' | '/riwayat' | '/anggaran' | '/tabungan' }
}

export type AssistantTelegramLink =
  | { status: 'unavailable' | 'unlinked' | 'awaiting' }
  | { status: 'linked'; url?: string }
  | { status: 'confirm'; telegramId: string; account: string | null }
