import { createContext, useContext } from 'react'
import type { ThemePreference } from './theme-preference'

export interface ThemeContextValue {
  theme: ThemePreference
  setTheme: (theme: ThemePreference) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useThemePreference(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useThemePreference must be used within ThemeProvider')
  return context
}
