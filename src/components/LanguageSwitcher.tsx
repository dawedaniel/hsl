import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Search, X } from 'lucide-react'
import { SITE_LANGUAGES, SOURCE_LANGUAGE, getSiteLanguage, setSiteLanguage } from '../lib/siteTranslate'

// Drapeau du Royaume-Uni en SVG pour le bouton (toujours visible, sans
// dépendre d'un service externe ; les émojis drapeaux ne s'affichent pas
// sous Windows).
const UkFlag = () => (
  <svg viewBox="0 0 60 30" preserveAspectRatio="none" className="w-7 h-[18px] rounded-sm shadow-sm ring-1 ring-black/10" aria-hidden="true">
    <clipPath id="gb-s"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
    <clipPath id="gb-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
    <g clipPath="url(#gb-s)">
      <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#gb-t)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </g>
  </svg>
)

// Drapeaux de la liste : images de flagcdn.com, chargées seulement à
// l'ouverture de la fenêtre (loading="lazy").
const Flag = ({ country }: { country: string }) => (
  <img
    src={`https://flagcdn.com/w40/${country}.png`}
    srcSet={`https://flagcdn.com/w80/${country}.png 2x`}
    alt=""
    loading="lazy"
    className="w-7 h-5 object-cover rounded-sm shadow-sm ring-1 ring-black/10 shrink-0 bg-gray-100"
  />
)

// Comparaison sans accents ni majuscules, pour la recherche.
const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const LanguageSwitcher = () => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const current = getSiteLanguage()

  useEffect(() => {
    if (!open) return
    setQuery('')
    const focusTimer = setTimeout(() => searchRef.current?.focus(), 50)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  // Langue active et français en tête, puis ordre alphabétique (nom français).
  const languages = useMemo(() => {
    const q = normalize(query.trim())
    const pinned = (code: string) => (code === current ? 0 : code === SOURCE_LANGUAGE ? 1 : 2)
    return SITE_LANGUAGES.filter(
      (l) => !q || normalize(l.name).includes(q) || normalize(l.fr).includes(q) || l.code.toLowerCase().startsWith(q)
    ).sort((a, b) => pinned(a.code) - pinned(b.code) || a.fr.localeCompare(b.fr, 'fr'))
  }, [query, current])

  return (
    // "notranslate" : le sélecteur reste lisible quelle que soit la langue active.
    <div className="notranslate" translate="no">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Changer de langue / Change language"
        title="Langue / Language"
        className="p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
      >
        <UkFlag />
      </button>

      {/* Rendu dans <body> : l'en-tête a un backdrop-filter qui piégerait un
          élément "fixed" à l'intérieur de sa propre zone. */}
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              translate="no"
              className="notranslate fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 py-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="language-modal-title"
                className="w-full max-w-3xl max-h-full flex flex-col bg-white rounded-2xl shadow-2xl"
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 pb-4 border-b border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 id="language-modal-title" className="text-lg font-bold text-gray-900">
                        Choisissez votre langue
                      </h2>
                      <p className="text-xs text-gray-500">{SITE_LANGUAGES.length} langues officielles disponibles</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Fermer"
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Rechercher une langue… / Search a language…"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                <div className="overflow-y-auto p-4">
                  {languages.length === 0 ? (
                    <p className="text-center text-sm text-gray-500 py-10">Aucune langue trouvée.</p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {languages.map((lang) => {
                        const active = lang.code === current
                        return (
                          <li key={lang.code}>
                            <button
                              type="button"
                              lang={lang.code}
                              onClick={() => (active ? setOpen(false) : setSiteLanguage(lang.code))}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-colors duration-200 ${
                                active
                                  ? 'border-primary bg-primary/5 text-primary'
                                  : 'border-gray-200 text-gray-800 hover:border-primary hover:bg-primary/5'
                              }`}
                            >
                              <Flag country={lang.flag} />
                              <span className="flex-1 min-w-0">
                                <span className={`block truncate text-sm ${active ? 'font-semibold' : 'font-medium'}`}>{lang.name}</span>
                                <span className="block truncate text-xs text-gray-500">{lang.fr}</span>
                              </span>
                              {active && <Check className="w-4 h-4 shrink-0" />}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>

                <p className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500">
                  Traduction automatique. Le site est rédigé en français.
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  )
}

export default LanguageSwitcher
