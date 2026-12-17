import { defaultTheme, type ThemePreference } from '~/utils/settings'

export type Theme = 'light' | 'dark'
const themeKey = 'dompet-santai-theme'

export function useTheme() {
  const preference = useState<ThemePreference>('browser-theme-preference', () => defaultTheme)
  const deviceTheme = useState<Theme>('device-theme', () => defaultTheme)
  const theme = computed(() => preference.value === 'system' ? deviceTheme.value : preference.value)

  function setPreference(value: ThemePreference) {
    preference.value = value
    localStorage.setItem(themeKey, value)
  }

  function observeBrowserTheme() {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function readDeviceTheme() {
      deviceTheme.value = media.matches ? 'dark' : 'light'
    }
    function readPreference(event?: StorageEvent) {
      try {
        if (event && (event.storageArea !== localStorage || (event.key !== null && event.key !== themeKey))) return
        const saved = localStorage.getItem(themeKey)
        preference.value = saved === 'light' || saved === 'dark' || saved === 'system' ? saved : defaultTheme
      } catch { /* Keep the current theme when storage is unavailable. */ }
    }
    readDeviceTheme()
    readPreference()
    media.addEventListener('change', readDeviceTheme)
    window.addEventListener('storage', readPreference)
    return () => {
      media.removeEventListener('change', readDeviceTheme)
      window.removeEventListener('storage', readPreference)
    }
  }

  const toggleTheme = () => setPreference(theme.value === 'dark' ? 'light' : 'dark')
  return { theme, preference: readonly(preference), setPreference, toggleTheme, observeBrowserTheme }
}
