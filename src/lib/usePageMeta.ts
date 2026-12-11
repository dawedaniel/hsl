import { useEffect } from 'react'

// Titre d'onglet et description (Google, aperçus de partage) propres à une page.
// Les valeurs par défaut d'index.html sont remises en quittant la page.
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previousTitle = document.title
    const previousDescription = meta?.content

    document.title = title
    if (meta) meta.content = description

    return () => {
      document.title = previousTitle
      if (meta && previousDescription !== undefined) meta.content = previousDescription
    }
  }, [title, description])
}
