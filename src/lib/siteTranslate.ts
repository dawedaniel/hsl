// Traduction automatique de tout le site via le traducteur web de Google.
// Le site est rédigé en français (langue source). Quand le visiteur choisit
// une autre langue, on pose le cookie "googtrans" lu par le script Google,
// puis on recharge la page : toutes les pages (y compris les contenus venant
// de l'API) sont alors traduites, et le restent pendant la navigation.
// Le script Google n'est chargé que si une langue autre que le français est
// active : rien n'est envoyé à Google pour les visiteurs francophones.

import { ALL_LANGUAGES } from './languages'

export type SiteLanguage = string

export const SOURCE_LANGUAGE: SiteLanguage = 'fr'

export const SITE_LANGUAGES = ALL_LANGUAGES

const COOKIE = 'googtrans'

function isSiteLanguage(value: string): value is SiteLanguage {
  return SITE_LANGUAGES.some((l) => l.code === value)
}

export function getSiteLanguage(): SiteLanguage {
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/)
  const target = match ? decodeURIComponent(match[1]).split('/')[2] : ''
  return target && isSiteLanguage(target) ? target : SOURCE_LANGUAGE
}

function writeCookie(value: string, maxAge: number) {
  const host = window.location.hostname
  // Google lit le cookie sur le domaine courant et sur le domaine parent :
  // on écrit (ou efface) les deux pour éviter qu'une ancienne valeur subsiste.
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${maxAge}`
  if (host.includes('.')) {
    document.cookie = `${COOKIE}=${value}; path=/; domain=.${host}; max-age=${maxAge}`
  }
}

export function setSiteLanguage(lang: SiteLanguage) {
  if (lang === getSiteLanguage()) return
  if (lang === SOURCE_LANGUAGE) {
    writeCookie('', 0)
  } else {
    writeCookie(`/${SOURCE_LANGUAGE}/${lang}`, 60 * 60 * 24 * 365)
  }
  window.location.reload()
}

// window.google est déjà typé par lib/socialAuth.ts (connexion Google) :
// on lit ici la partie "translate" avec son propre type.
type TranslateWindow = Window & {
  googleTranslateElementInit?: () => void
  google?: {
    translate?: {
      TranslateElement: new (options: Record<string, unknown>, elementId: string) => unknown
    }
  }
}

export function initSiteTranslation() {
  const lang = getSiteLanguage()
  document.documentElement.lang = lang
  if (lang === SOURCE_LANGUAGE) return

  if (!document.getElementById('google_translate_element')) {
    const holder = document.createElement('div')
    holder.id = 'google_translate_element'
    holder.style.display = 'none'
    document.body.appendChild(holder)
  }

  const w = window as TranslateWindow
  w.googleTranslateElementInit = () => {
    const translate = w.google?.translate
    if (!translate) return
    new translate.TranslateElement(
      {
        pageLanguage: SOURCE_LANGUAGE,
        autoDisplay: false
      },
      'google_translate_element'
    )
  }

  const script = document.createElement('script')
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
  script.async = true
  document.body.appendChild(script)
}

// Le traducteur remplace les nœuds texte par des balises <font>. Quand React
// met ensuite à jour ces textes, il tente de retirer des nœuds qui ne sont plus
// à leur place et la page plante (problème connu React + Google Traduction).
// Ce correctif rend ces deux opérations tolérantes.
export function patchDomForTranslation() {
  if (typeof Node !== 'function' || !Node.prototype) return
  const originalRemoveChild = Node.prototype.removeChild
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      return child
    }
    return originalRemoveChild.call(this, child) as T
  }
  const originalInsertBefore = Node.prototype.insertBefore
  Node.prototype.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return newNode
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T
  }
}
