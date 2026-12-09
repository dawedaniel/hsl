import React from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, Star, Users, Wifi, Car, Coffee, Check, MessageCircle, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { Property } from '../types'
import { propertyWhatsappLink } from '../lib/whatsapp'

interface PropertyCardProps {
  property: Property
  onToggleFavorite?: (property: Property) => void
  isFavorite?: boolean
}

// Associe une icône à un équipement à partir de mots-clés présents dans son
// nom (ex: "Wi-Fi gratuit" -> icône wifi), plutôt que d'exiger un code exact :
// plus tolérant si la liste d'équipements évolue côté serveur.
const getAmenityIcon = (name: string): React.ReactNode => {
  const normalized = name.toLowerCase()
  if (normalized.includes('wi-fi') || normalized.includes('wifi')) {
    return <Wifi className="w-4 h-4" />
  }
  if (normalized.includes('parking')) {
    return <Car className="w-4 h-4" />
  }
  if (normalized.includes('petit-déjeuner') || normalized.includes('breakfast')) {
    return <Coffee className="w-4 h-4" />
  }
  return <Check className="w-4 h-4" />
}

// "Coup de cœur voyageurs" : badge mettant en avant les hébergements les
// mieux notés et avec un nombre suffisant d'avis pour être jugés fiables.
const isGuestFavorite = (property: Property): boolean => property.rating >= 4.8 && property.reviews >= 10

const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onToggleFavorite,
  isFavorite = false
}) => {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
      className="card overflow-hidden group"
    >
      <div className="relative">
        <img
          src={property.image}
          alt={property.title}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />

        <button
          onClick={() => onToggleFavorite?.(property)}
          className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-all duration-200"
        >
          <Heart
            className={`w-5 h-5 ${
              isFavorite ? 'text-accent fill-accent' : 'text-gray-600'
            }`}
          />
        </button>

        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {isGuestFavorite(property) && (
            <div className="flex items-center space-x-1 bg-white text-gray-900 px-3 py-1 rounded-full text-xs font-semibold shadow">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              <span>Coup de cœur voyageurs</span>
            </div>
          )}
          {property.featured && (
            <div className="bg-secondary text-white px-3 py-1 rounded-full text-xs font-semibold">
              Mis en avant
            </div>
          )}
        </div>

        <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full">
          <span className="text-lg font-bold text-primary">{property.price}€</span>
          <span className="text-sm text-gray-600 ml-1">/ nuit</span>
        </div>
      </div>

      <div className="p-6">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1">
            {property.title}
          </h3>
        </div>

        <div className="flex items-center text-gray-600 mb-3">
          <MapPin className="w-4 h-4 mr-1 flex-shrink-0" />
          <span className="text-sm truncate">{property.location}</span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <Users className="w-4 h-4 mr-1" />
              <span>{property.guests} pers.</span>
            </div>
            <div>
              <span>{property.rooms} {property.rooms > 1 ? 'chambres' : 'chambre'}</span>
            </div>
          </div>

          {property.rating > 0 && (
            <div className="flex items-center">
              <Star className="w-4 h-4 text-secondary fill-secondary mr-1" />
              <span className="text-sm font-medium text-gray-900">{property.rating}</span>
              <span className="text-sm text-gray-600 ml-1">({property.reviews})</span>
            </div>
          )}
        </div>

        {property.amenities.length > 0 && (
          <div className="flex items-center space-x-3 mb-4">
            {property.amenities.slice(0, 3).map((amenity) => (
              <div key={amenity} className="flex items-center text-gray-600" title={amenity}>
                {getAmenityIcon(amenity)}
              </div>
            ))}
            {property.amenities.length > 3 && (
              <span className="text-xs text-gray-500">
                +{property.amenities.length - 3} autres
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <Link to={`/property/${property.id}`} className="flex-1 text-center btn-primary">
            Voir les détails
          </Link>
          <a
            href={propertyWhatsappLink(property.title, property.location)}
            target="_blank"
            rel="noopener noreferrer"
            title="Réserver via WhatsApp"
            aria-label="Réserver via WhatsApp"
            className="p-2.5 bg-[#25D366] text-white rounded-lg hover:brightness-95 transition-all duration-200 flex-shrink-0"
          >
            <MessageCircle className="w-5 h-5" />
          </a>
        </div>
      </div>
    </motion.div>
  )
}

export default PropertyCard
