import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Grid, List, SlidersHorizontal, Map as MapIcon } from 'lucide-react'
import PropertyMap from '../components/PropertyMap'
import PropertyCard from '../components/PropertyCard'
import SearchBar, { SearchFilters } from '../components/SearchBar'
import { apiFetch, ApiError } from '../lib/api'
import { Property } from '../types'
import { useFavorites } from '../context/FavoritesContext'

const typeLabelToValue: Record<string, string> = {
  villa: 'Villa',
  apartment: 'Appartement',
  house: 'Maison',
  studio: 'Studio',
  chalet: 'Chalet',
}

const defaultFilters: SearchFilters = {
  location: '',
  checkIn: '',
  checkOut: '',
  guests: 1,
  priceRange: [0, 500],
  propertyType: 'all',
  rentalType: 'any',
  bedrooms: 0,
  amenities: [],
  freeCancellation: false,
  minRating: 0,
}

const Properties = () => {
  const [searchParams] = useSearchParams()
  const { isFavorite, toggleFavorite } = useFavorites()
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid')
  const [sortBy, setSortBy] = useState('featured')

  const initialType = searchParams.get('type')
  const initialLocation = searchParams.get('location')
  const initialRentalType = searchParams.get('rentalType')
  const initialGuests = Number(searchParams.get('guests')) || 1
  const initialMinRating = Number(searchParams.get('minRating')) || 0
  const [filters, setFilters] = useState<SearchFilters>({
    ...defaultFilters,
    propertyType: initialType && typeLabelToValue[initialType] ? initialType : 'all',
    location: initialLocation ?? '',
    checkIn: searchParams.get('checkIn') ?? '',
    checkOut: searchParams.get('checkOut') ?? '',
    guests: initialGuests,
    freeCancellation: searchParams.get('freeCancellation') === 'true',
    minRating: initialMinRating,
    rentalType:
      initialRentalType === 'short_term' || initialRentalType === 'long_term'
        ? initialRentalType
        : 'any',
  })

  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams()
    if (filters.location.trim()) params.set('location', filters.location.trim())
    if (filters.propertyType !== 'all') {
      params.set('type', typeLabelToValue[filters.propertyType])
    }
    if (filters.priceRange[0] > 0) params.set('minPrice', String(filters.priceRange[0]))
    if (filters.priceRange[1] < 500) params.set('maxPrice', String(filters.priceRange[1]))
    if (filters.guests > 1) params.set('guests', String(filters.guests))
    if (filters.rentalType && filters.rentalType !== 'any') {
      params.set('rentalType', filters.rentalType)
    }
    if (filters.bedrooms > 0) params.set('bedrooms', String(filters.bedrooms))
    if (filters.amenities.length > 0) params.set('amenities', filters.amenities.join(','))
    if (filters.checkIn) params.set('checkIn', filters.checkIn)
    if (filters.checkOut) params.set('checkOut', filters.checkOut)
    if (filters.freeCancellation) params.set('freeCancellation', 'true')
    if (filters.minRating) params.set('minRating', String(filters.minRating))

    setLoading(true)
    setError(null)
    const query = params.toString()
    apiFetch<{ properties: Property[] }>(`/properties${query ? `?${query}` : ''}`)
      .then((data) => setProperties(data.properties))
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Impossible de charger les hébergements.')
        setProperties([])
      })
      .finally(() => setLoading(false))
  }, [filters])

  const sortedProperties = useMemo(() => {
    const list = [...properties]
    switch (sortBy) {
      case 'price-low':
        return list.sort((a, b) => a.price - b.price)
      case 'price-high':
        return list.sort((a, b) => b.price - a.price)
      case 'rating':
        return list.sort((a, b) => b.rating - a.rating)
      case 'featured':
      default:
        return list.sort((a, b) => Number(b.featured) - Number(a.featured))
    }
  }, [properties, sortBy])

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
          >
            Tous nos hébergements
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600"
          >
            {loading
              ? 'Chargement...'
              : `${sortedProperties.length} hébergement${sortedProperties.length > 1 ? 's' : ''} disponible${sortedProperties.length > 1 ? 's' : ''}`}
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <SearchBar initialFilters={filters} onSearch={setFilters} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 mb-8"
        >
          <div className="flex items-center space-x-4">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input w-auto"
            >
              <option value="featured">Mis en avant</option>
              <option value="price-low">Prix croissant</option>
              <option value="price-high">Prix décroissant</option>
              <option value="rating">Mieux notés</option>
            </select>

            {filters.propertyType !== 'all' && (
              <span className="inline-flex items-center space-x-2 text-sm text-primary bg-primary/10 px-3 py-2 rounded-lg">
                <SlidersHorizontal className="w-4 h-4" />
                <span>{typeLabelToValue[filters.propertyType]}</span>
                <button
                  onClick={() => setFilters({ ...filters, propertyType: 'all' })}
                  className="font-semibold hover:text-primary/70"
                >
                  ×
                </button>
              </span>
            )}

            {filters.freeCancellation && (
              <span className="inline-flex items-center space-x-2 text-sm text-green-700 bg-green-100 px-3 py-2 rounded-lg">
                <span>Annulation gratuite</span>
                <button onClick={() => setFilters({ ...filters, freeCancellation: false })} className="font-semibold">×</button>
              </span>
            )}

            {filters.rentalType !== 'any' && (
              <span className="inline-flex items-center space-x-2 text-sm text-secondary bg-secondary/10 px-3 py-2 rounded-lg">
                <SlidersHorizontal className="w-4 h-4" />
                <span>{filters.rentalType === 'short_term' ? 'Courte durée' : 'Longue durée'}</span>
                <button
                  onClick={() => setFilters({ ...filters, rentalType: 'any' })}
                  className="font-semibold hover:text-secondary/70"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors duration-200 ${
                viewMode === 'grid' ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Grid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors duration-200 ${
                viewMode === 'list' ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('map')}
              title="Recherche par carte"
              className={`p-2 rounded-lg transition-colors duration-200 ${
                viewMode === 'map' ? 'bg-primary text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <MapIcon className="w-5 h-5" />
            </button>
          </div>
        </motion.div>

        {error ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Impossible de charger les hébergements</h2>
            <p className="text-gray-600">{error}</p>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sortedProperties.length > 0 && viewMode === 'map' ? (
          <PropertyMap properties={sortedProperties} />
        ) : sortedProperties.length > 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className={`grid gap-8 ${
              viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
            }`}
          >
            {sortedProperties.map((property, index) => (
              <motion.div
                key={property.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index }}
              >
                <PropertyCard
                  property={property}
                  onToggleFavorite={toggleFavorite}
                  isFavorite={isFavorite(property.id)}
                />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Aucun hébergement ne correspond à votre recherche</h2>
            <p className="text-gray-600 mb-6">Essayez d'élargir vos critères (budget, destination ou nombre de voyageurs).</p>
            <button onClick={() => setFilters(defaultFilters)} className="btn-primary">
              Réinitialiser les filtres
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Properties
