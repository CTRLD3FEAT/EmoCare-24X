'use client'

import React, { createContext, useContext, useState, ReactNode } from 'react'
import { Language } from '@/types'
import i18n from '@/data/i18n/strings'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: typeof i18n['en']
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: i18n.en,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en')
  const t = i18n[language]

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
