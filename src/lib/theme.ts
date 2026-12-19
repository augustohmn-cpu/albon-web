import { createContext, useContext } from 'react'

export type Theme = 'dark' | 'light'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const ThemeContext = createContext<ThemeContextValue>({ theme: 'dark', setTheme: () => {} })

export const useTheme = () => useContext(ThemeContext)
