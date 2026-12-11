import React, { useState } from 'react'
import { Search, MapPin, Calendar, Users, SlidersHorizontal } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

export interface SearchFilters {
  location: string
  checkIn: string
  checkOut: string
  guests: number
  priceRange: [number, number]
  propertyType: string
  rentalType: string
  bedrooms: number
  amenities: string[]
  freeCancellation?: boolean
  minRating?: number
}

export const AMENITY_OPTIONS = [
  'Wi-Fi gratuit',
  'Piscine privée',
  'Parking privé',
  'Climatisation',
  'Cuisine équipée',
  'Animaux admis',
  'Accessible PMR',
]

interface SearchBarProps {
  onSearch?: (filters: SearchFilters) => void
  initialFilters?: SearchFilters
  className?: string
}

const defaultFilters: SearchFilters = {
  location: '',
  checkIn: '',
  checkOut: '',
  guests: 2,
  priceRange: [0, 500],
  propertyType: 'all',
  rentalType: 'any',
  bedrooms: 0,
  amenities: [],
  freeCancellation: false,
  minRating: 0
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch, initialFilters, className = '' }) => {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters ?? defaultFilters)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const navigate = useNavigate()

  // Sans gestionnaire (ex. page d'accueil), la recherche ouvre la liste des
  // hébergements avec les critères dans l'URL.
  const handleSearch = () => {
    if (onSearch) {
      onSearch(filters)
      return
    }
    const params = new URLSearchParams()
    if (filters.location.trim()) params.set('location', filters.location.trim())
    if (filters.checkIn) params.set('checkIn', filters.checkIn)
    if (filters.checkOut) params.set('checkOut', filters.checkOut)
    if (filters.guests > 1) params.set('guests', String(filters.guests))
    if (filters.freeCancellation) params.set('freeCancellation', 'true')
    if (filters.minRating) params.set('minRating', String(filters.minRating))
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ''}`)
  }

  const toggleAmenity = (amenity: string) => {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity]
    }))
  }

  return (
    <div className={`bg-white rounded-2xl shadow-xl p-6 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-2">Destination</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <input
              type="text"
              placeholder="Où souhaitez-vous aller ?"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className="input !pl-12"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Arrivée</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <input
              type="date"
              value={filters.checkIn}
              onChange={(e) => setFilters({ ...filters, checkIn: e.target.value })}
              className="input !pl-12"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Départ</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <input
              type="date"
              value={filters.checkOut}
              onChange={(e) => setFilters({ ...filters, checkOut: e.target.value })}
              className="input !pl-12"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Voyageurs</label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <select
              value={filters.guests}
              onChange={(e) => setFilters({ ...filters, guests: parseInt(e.target.value) })}
              className="input !pl-12"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                <option key={num} value={num}>{num} {num === 1 ? 'personne' : 'personnes'}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <motion.div
        initial={false}
        animate={{ height: showAdvanced ? 'auto' : 0, opacity: showAdvanced ? 1 : 0 }}
        className="overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Type de logement</label>
            <select
              value={filters.propertyType}
              onChange={(e) => setFilters({ ...filters, propertyType: e.target.value })}
              className="input"
            >
              <option value="all">Tous les types</option>
              <option value="apartment">Appartement</option>
              <option value="house">Maison</option>
              <option value="villa">Villa</option>
              <option value="studio">Studio</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Durée du séjour</label>
            <select
              value={filters.rentalType}
              onChange={(e) => setFilters({ ...filters, rentalType: e.target.value })}
              className="input"
            >
              <option value="any">Courte ou longue durée</option>
              <option value="short_term">Courte durée</option>
              <option value="long_term">Longue durée</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Budget par nuit</label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                placeholder="Min"
                value={filters.priceRange[0]}
                onChange={(e) => setFilters({
                  ...filters,
                  priceRange: [parseInt(e.target.value) || 0, filters.priceRange[1]]
                })}
                className="input flex-1"
              />
              <span className="text-gray-500">-</span>
              <input
                type="number"
                placeholder="Max"
                value={filters.priceRange[1]}
                onChange={(e) => setFilters({
                  ...filters,
                  priceRange: [filters.priceRange[0], parseInt(e.target.value) || 500]
                })}
                className="input flex-1"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Chambres (min.)</label>
            <select
              value={filters.bedrooms}
              onChange={(e) => setFilters({ ...filters, bedrooms: parseInt(e.target.value) })}
              className="input"
            >
              <option value={0}>Peu importe</option>
              {[1, 2, 3, 4].map((num) => (
                <option key={num} value={num}>{num}+ chambre{num > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Note minimale</label>
            <select
              value={filters.minRating ?? 0}
              onChange={(e) => setFilters({ ...filters, minRating: parseFloat(e.target.value) })}
              className="input"
            >
              <option value={0}>Toutes les notes</option>
              <option value={3}>3+ ★</option>
              <option value={4}>4+ ★</option>
              <option value={4.5}>4,5+ ★</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-end">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none py-2">
              <input
                type="checkbox"
                checked={!!filters.freeCancellation}
                onChange={(e) => setFilters({ ...filters, freeCancellation: e.target.checked })}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm text-gray-700">Annulation gratuite uniquement</span>
            </label>
          </div>

          <div className="md:col-span-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Équipements</label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((amenity) => (
                <button
                  key={amenity}
                  type="button"
                  onClick={() => toggleAmenity(amenity)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors duration-200 ${
                    filters.amenities.includes(amenity)
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {amenity}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center space-x-2 text-primary hover:text-primary/80 transition-colors duration-200"
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span>{showAdvanced ? 'Masquer' : 'Plus de filtres'}</span>
        </button>

        <button onClick={handleSearch} className="btn-primary flex items-center space-x-2">
          <Search className="w-5 h-5" />
          <span>Rechercher</span>
        </button>
      </div>
    </div>
  )
}

export default SearchBar
