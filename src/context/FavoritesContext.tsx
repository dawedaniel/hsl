import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { apiFetch } from '../lib/api'
import { Property } from '../types'
import { useAuth } from './AuthContext'

interface FavoritesContextValue {
  favorites: Property[]
  loading: boolean
  isFavorite: (id: string) => boolean
  toggleFavorite: (property: Property) => void
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined)

export const FavoritesProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [favorites, setFavorites] = useState<Property[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) {
      setFavorites([])
      return
    }
    setLoading(true)
    apiFetch<{ favorites: Property[] }>('/favorites', { auth: true })
      .then((data) => setFavorites(data.favorites))
      .catch(() => setFavorites([]))
      .finally(() => setLoading(false))
  }, [user])

  const isFavorite = (id: string) => favorites.some((p) => p.id === id)

  const toggleFavorite = (property: Property) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    const alreadyFavorite = isFavorite(property.id)

    // Mise à jour optimiste : l'UI réagit immédiatement, on synchronise avec
    // le serveur en arrière-plan et on annule en cas d'échec.
    setFavorites((prev) =>
      alreadyFavorite ? prev.filter((p) => p.id !== property.id) : [property, ...prev]
    )

    const request = alreadyFavorite
      ? apiFetch(`/favorites/${property.id}`, { method: 'DELETE', auth: true })
      : apiFetch(`/favorites/${property.id}`, { method: 'POST', auth: true })

    request.catch(() => {
      setFavorites((prev) =>
        alreadyFavorite
          ? [property, ...prev]
          : prev.filter((p) => p.id !== property.id)
      )
    })
  }

  return (
    <FavoritesContext.Provider value={{ favorites, loading, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export const useFavorites = (): FavoritesContextValue => {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites doit être utilisé dans un FavoritesProvider')
  return ctx
}
