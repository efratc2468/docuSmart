export type ThemePreference = 'light' | 'dark'

export const DEFAULT_THEME: ThemePreference = 'light'

export interface ThemeStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export interface ThemeRoot {
  dataset: {
    theme?: string
  }
}

export function getThemeStorageKey(userId: string): string {
  return `docusmart:theme:${userId}`
}

export function loadThemePreference(userId: string, storage: ThemeStorage): ThemePreference {
  return storage.getItem(getThemeStorageKey(userId)) === 'dark' ? 'dark' : DEFAULT_THEME
}

export function saveThemePreference(
  userId: string,
  theme: ThemePreference,
  storage: ThemeStorage,
): void {
  storage.setItem(getThemeStorageKey(userId), theme)
}

export function applyTheme(theme: ThemePreference, root: ThemeRoot): void {
  root.dataset.theme = theme
}
