'use client'
import { createContext, useContext, useState, useEffect, useCallback } from 'react'

export type Locale = 'tr' | 'en'
export type Theme = 'light' | 'dark'

type LocaleContextType = {
  locale: Locale
  setLocale: (l: Locale) => void
  hasPublications: boolean
}
type ThemeContextType = {
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
}

const LOCALE_KEY = 'portfolio-locale'
const THEME_KEY = 'portfolio-theme'

function applyThemeToDom(theme: Theme) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

const LocaleContext = createContext<LocaleContextType>({
  locale: 'tr',
  setLocale: () => {},
  hasPublications: false,
})

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
})

export function LocaleProvider({
  children,
  hasPublications = false,
}: {
  children: React.ReactNode
  hasPublications?: boolean
}) {
  const [locale, setLocaleState] = useState<Locale>('tr')
  const [theme, setThemeState] = useState<Theme>('light')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    try {
      const savedLocale = window.localStorage.getItem(LOCALE_KEY)
      if (savedLocale === 'en' || savedLocale === 'tr') {
        setLocaleState(savedLocale)
        document.documentElement.lang = savedLocale
      }

      const savedTheme = window.localStorage.getItem(THEME_KEY)
      const domTheme = document.documentElement.getAttribute('data-theme')
      const initialTheme: Theme =
        savedTheme === 'dark' || savedTheme === 'light'
          ? savedTheme
          : domTheme === 'dark' || domTheme === 'light'
            ? domTheme
            : window.matchMedia('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light'

      setThemeState(initialTheme)
      applyThemeToDom(initialTheme)
    } catch {
      // Ignore storage access errors
    }
    setMounted(true)
  }, [])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      window.localStorage.setItem(LOCALE_KEY, next)
      document.documentElement.lang = next
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    try {
      window.localStorage.setItem(THEME_KEY, next)
      applyThemeToDom(next)
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem(THEME_KEY, next)
        applyThemeToDom(next)
      } catch {
        // Ignore storage access errors
      }
      return next
    })
  }, [])

  return (
    <ThemeContext.Provider
      value={{ theme: mounted ? theme : 'light', setTheme, toggleTheme }}
    >
      <LocaleContext.Provider
        value={{ locale: mounted ? locale : 'tr', setLocale, hasPublications }}
      >
        {children}
      </LocaleContext.Provider>
    </ThemeContext.Provider>
  )
}

export const useLocale = () => useContext(LocaleContext)
export const useTheme = () => useContext(ThemeContext)
