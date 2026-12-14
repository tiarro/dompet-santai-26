import { languageCookie, normalizeLanguage, translate, translateCategory, type AppLanguage } from '~/utils/language'
import type { NoteCategory } from '~/utils/categories'

export function useAppLanguage() {
  const preference = useCookie<string>(languageCookie, { default: () => 'id', path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 })
  const language = computed<AppLanguage>({ get: () => normalizeLanguage(preference.value), set: value => { preference.value = normalizeLanguage(value) } })
  const locale = computed(() => language.value === 'en' ? 'en-GB' : 'id-ID')
  const t = (message: string | null | undefined, values?: Record<string, string | number>) => translate(language.value, message, values)
  const categoryLabel = (category?: (Pick<NoteCategory, 'label'> & { id?: string }) | null) => translateCategory(language.value, category)
  return { language, locale, t, categoryLabel }
}
