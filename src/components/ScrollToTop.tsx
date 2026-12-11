import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Remonte en haut de page à chaque changement de page. Sans ça, une page
// ouverte depuis le pied de page s'affichait déjà défilée vers le bas.
// Le bouton retour du navigateur (POP) garde la position où on était.
const ScrollToTop = () => {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType === 'POP') return
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash, navigationType])

  return null
}

export default ScrollToTop
