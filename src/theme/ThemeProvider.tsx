import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/useAuth'
import { ThemeContext } from './ThemeContext'
import {
  applyTheme,
  DEFAULT_THEME,
  loadThemePreference,
  saveThemePreference,
  type ThemePreference,
} from './theme-preference'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [savedPreference, setSavedPreference] = useState<{
    userId: string
    theme: ThemePreference
  } | null>(null)
  const theme = useMemo(
    () => userId
      ? savedPreference?.userId === userId
        ? savedPreference.theme
        : loadThemePreference(userId, window.localStorage)
      : DEFAULT_THEME,
    [savedPreference, userId],
  )

  useEffect(() => {
    applyTheme(theme, document.documentElement)
  }, [theme])

  const setTheme = useCallback((nextTheme: ThemePreference) => {
    if (!userId) return

    saveThemePreference(userId, nextTheme, window.localStorage)
    setSavedPreference({ userId, theme: nextTheme })
    applyTheme(nextTheme, document.documentElement)
  }, [userId])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
