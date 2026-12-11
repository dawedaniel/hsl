import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { translations, Language } from '../i18n/translations'

const STORAGE_KEY = 'hsl_language'

interface LanguageContextValue {
  language: Language
  setLanguage: (lang: Language) => void
  // Récupère une chaîne traduite via un chemin "section.cle" (ex: "nav.home").
  t: (path: string) => string
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'fr'
  // Le site reste rédigé en français : les autres langues sont produites par
  // la traduction automatique (voir lib/siteTranslate.ts).
  return 'fr'
}

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language)
  }, [language])

  const setLanguage = (lang: Language) => setLanguageState(lang)

  const t = (path: string): string => {
    const [section, key] = path.split('.')
    const dict = translations[language] as Record<string, Record<string, string>>
    return dict?.[section]?.[key] ?? path
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
