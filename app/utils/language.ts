import english from '../locales/en.json'
import type { NoteCategory } from './categories'

export type AppLanguage = 'id' | 'en'
export const languageCookie = 'dompet-santai-language'
export const normalizeLanguage = (value: unknown): AppLanguage => value === 'en' ? 'en' : 'id'

const messages: Record<string, string> = english
const variableMessages = Object.entries(messages).filter(([source]) => /\{\w+\}/.test(source)).map(([source, result]) => {
  const keys: string[] = []
  const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(\w+)\\\}/g, (_, key: string) => { keys.push(key); return '(.+?)' })
  return { pattern: new RegExp('^' + escaped + '$'), keys, result }
})

/** Translate application copy only; user-created names and descriptions bypass this function. */
export function translate(language: AppLanguage, message: string | null | undefined, values: Record<string, string | number> = {}) {
  const source = message ?? ''
  let translated = language === 'en' && Object.hasOwn(messages, source.trim())
    ? source.replace(source.trim(), messages[source.trim()]!) : source
  // Validation messages remain stable in storage; translate known shapes at the UI boundary.
  if (language === 'en' && translated === source && !Object.keys(values).length) {
    for (const message of variableMessages) {
      const match = source.match(message.pattern)
      if (!match) continue
      translated = message.result.replace(/\{(\w+)\}/g, (_, key: string) => {
        const value = match[message.keys.indexOf(key) + 1] ?? ''
        return key === 'wallet' ? messages[value] ?? value : value
      })
      break
    }
  }
  return translated.replace(/\{(\w+)\}/g, (token, key: string) => Object.hasOwn(values, key) ? String(values[key]) : token)
}

export function translateCategory(language: AppLanguage, category?: (Pick<NoteCategory, 'label'> & { id?: string }) | null): string {
  return category?.id?.startsWith('custom-') ? category.label : translate(language, category?.label ?? 'Kategori tidak tersedia')
}
