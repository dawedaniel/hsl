import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, LogIn, Share2 } from 'lucide-react'
import PropertyCard from '../components/PropertyCard'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'

const Favorites = () => {
  const { user } = useAuth()
  const { favorites, loading, isFavorite, toggleFavorite } = useFavorites()

  // Partage la liste des favoris (noms des hébergements + lien du site),
  // pour inviter d'autres personnes à les consulter.
  const handleShareFavorites = async () => {
    const text = `Mes hébergements favoris sur HomeSweetLoc :\n${favorites
      .map((p) => `- ${p.title} (${p.location})`)
      .join('\n')}`
    const url = `${window.location.origin}/properties`

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Mes favoris HomeSweetLoc', text, url })
      } catch {
        // L'utilisateur a annulé le partage.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      alert('Liste de vos favoris copiée dans le presse-papiers !')
    } catch {
      alert(text)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg p-12 text-center max-w-md">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <LogIn className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Connectez-vous pour voir vos favoris</h1>
          <p className="text-gray-600 mb-6">
            Vos hébergements favoris sont liés à votre compte, afin de les retrouver sur n'importe quel appareil.
          </p>
          <Link to="/login" state={{ from: '/favorites' }} className="btn-primary">
            Se connecter
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-bold text-gray-900"
          >
            Mes favoris
          </motion.h1>
          {favorites.length > 0 && (
            <button
              onClick={handleShareFavorites}
              className="inline-flex items-center space-x-2 text-primary font-semibold hover:text-primary/80 transition-colors duration-200"
            >
              <Share2 className="w-5 h-5" />
              <span>Partager mes favoris</span>
            </button>
          )}
        </div>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-xl text-gray-600 mb-10"
        >
          {loading
            ? 'Chargement...'
            : favorites.length > 0
              ? `${favorites.length} hébergement${favorites.length > 1 ? 's' : ''} enregistré${favorites.length > 1 ? 's' : ''}`
              : 'Vous n\'avez pas encore d\'hébergement favori'}
        </motion.p>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : favorites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {favorites.map((property, index) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
              >
                <PropertyCard
                  property={property}
                  onToggleFavorite={toggleFavorite}
                  isFavorite={isFavorite(property.id)}
                />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-8 h-8 text-accent" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Aucun favori pour le moment</h2>
            <p className="text-gray-600 mb-6">
              Cliquez sur le cœur d'un hébergement pour l'ajouter à vos favoris et le retrouver facilement ici.
            </p>
            <Link to="/properties" className="btn-primary">
              Découvrir les hébergements
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default Favorites
