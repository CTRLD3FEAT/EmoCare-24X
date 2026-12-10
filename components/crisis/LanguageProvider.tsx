'use client'

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { Language } from '@/types'
import i18n, { TranslationDictionary } from '@/data/i18n/strings'

export type ThemeMode = 'system' | 'light' | 'dark'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: TranslationDictionary
  theme: ThemeMode
  setTheme: (mode: ThemeMode) => void
  toggleTheme: () => void
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: i18n.en,
  theme: 'system',
  setTheme: () => {},
  toggleTheme: () => {},
})

const LANG_STORAGE_KEY = '24x_lang'
const THEME_STORAGE_KEY = '24x_theme'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en')
  const [theme, setThemeState] = useState<ThemeMode>('system')
  const [preferencesLoaded, setPreferencesLoaded] = useState(false)

  // Hydrate saved preferences once on client mount
  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY)
      if (savedLang === 'en' || savedLang === 'si' || savedLang === 'ta') {
        setLanguageState(savedLang)
      }
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
        setThemeState(savedTheme)
      }
    } catch {
      // Ignore storage failures in restricted contexts
    } finally {
      setPreferencesLoaded(true)
    }
  }, [])

  // Keep <html lang={language}> synced dynamically
  useEffect(() => {
    document.documentElement.lang = language
    if (!preferencesLoaded) return
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language)
    } catch {
      // Ignore storage failures
    }
  }, [language, preferencesLoaded])

  // Sync theme classes on <html> and respond to system preference changes
  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      root.classList.remove('light', 'dark')
      if (theme === 'dark') {
        root.classList.add('dark')
      } else if (theme === 'light') {
        root.classList.add('light')
      } else if (mediaQuery.matches) {
        root.classList.add('dark')
      }
    }

    applyTheme()
    mediaQuery.addEventListener('change', applyTheme)
    if (preferencesLoaded) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme)
      } catch {
        // Ignore storage failures
      }
    }
    return () => mediaQuery.removeEventListener('change', applyTheme)
  }, [theme, preferencesLoaded])

  const setLanguage = (lang: Language) => setLanguageState(lang)
  const setTheme = (mode: ThemeMode) => setThemeState(mode)
  const toggleTheme = () => {
    setThemeState((prev) => {
      if (prev === 'dark') return 'light'
      if (prev === 'light') return 'dark'
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      return prefersDark ? 'light' : 'dark'
    })
  }

  const t = i18n[language] || i18n.en

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, theme, setTheme, toggleTheme }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
