import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { Property } from '../types'

// Sélection d'hébergements à comparer (3 maximum), conservée dans le
// navigateur pour survivre à la navigation entre les pages.
const STORAGE_KEY = 'hsl_compare'
export const MAX_COMPARE = 3

interface CompareContextValue {
  items: Property[]
  isCompared: (id: string) => boolean
  toggleCompare: (property: Property) => void
  clearCompare: () => void
  isFull: boolean
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined)

function loadInitial(): Property[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : []
  } catch {
    return []
  }
}

export const CompareProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<Property[]>(loadInitial)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const isCompared = (id: string) => items.some((p) => p.id === id)

  const toggleCompare = (property: Property) => {
    setItems((prev) => {
      if (prev.some((p) => p.id === property.id)) return prev.filter((p) => p.id !== property.id)
      if (prev.length >= MAX_COMPARE) return prev
      return [...prev, property]
    })
  }

  return (
    <CompareContext.Provider
      value={{ items, isCompared, toggleCompare, clearCompare: () => setItems([]), isFull: items.length >= MAX_COMPARE }}
    >
      {children}
    </CompareContext.Provider>
  )
}

export const useCompare = (): CompareContextValue => {
  const ctx = useContext(CompareContext)
  if (!ctx) throw new Error('useCompare doit être utilisé dans un CompareProvider')
  return ctx
}
