import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, ArrowRight } from 'lucide-react'

interface Destination {
  city: string
  tagline: string
  description: string
  image: string
}

const destinations: Destination[] = [
  {
    city: 'Douala',
    tagline: 'La capitale économique',
    description:
      "Le cœur battant des affaires du Cameroun. Appartements modernes, villas de standing et un accès direct au plus grand port du pays.",
    image: 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg',
  },
  {
    city: 'Yaoundé',
    tagline: 'La capitale politique',
    description:
      "Bâtie sur sept collines, Yaoundé offre un cadre résidentiel calme et verdoyant, idéal pour un séjour professionnel ou familial.",
    image: 'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg',
  },
  {
    city: 'Kribi',
    tagline: 'La perle balnéaire',
    description:
      "Plages de sable fin, chutes de la Lobé se jetant dans l'océan, et bungalows les pieds dans l'eau pour des vacances inoubliables.",
    image: 'https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg',
  },
  {
    city: 'Limbé',
    tagline: 'Entre volcan et océan',
    description:
      "Plages de sable noir volcanique, jardin botanique centenaire et vue imprenable sur le Mont Cameroun.",
    image: 'https://images.pexels.com/photos/1174732/pexels-photo-1174732.jpeg',
  },
  {
    city: 'Buea',
    tagline: 'Au pied du Mont Cameroun',
    description:
      "Climat frais et montagneux, point de départ idéal pour l'ascension du plus haut sommet d'Afrique de l'Ouest.",
    image: 'https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg',
  },
]

const Destinations = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Nos <span className="text-gradient">destinations</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600"
          >
            Du Cameroun au reste du monde : découvrez les villes où HomeSweetLoc vous accueille déjà,
            avec de nouvelles destinations internationales à venir.
          </motion.p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {destinations.map((destination, index) => (
              <motion.div
                key={destination.city}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card overflow-hidden group"
              >
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={destination.image}
                    alt={destination.city}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 text-white">
                    <div className="flex items-center space-x-1 text-sm mb-1 opacity-90">
                      <MapPin className="w-4 h-4" />
                      <span>Cameroun</span>
                    </div>
                    <h3 className="text-2xl font-bold">{destination.city}</h3>
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-secondary font-semibold text-sm mb-2">{destination.tagline}</p>
                  <p className="text-gray-600 mb-4">{destination.description}</p>
                  <Link
                    to={`/properties?location=${encodeURIComponent(destination.city)}`}
                    className="inline-flex items-center space-x-2 text-primary font-semibold hover:space-x-3 transition-all duration-200"
                  >
                    <span>Voir les hébergements</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            ))}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: destinations.length * 0.1 }}
              viewport={{ once: true }}
              className="card flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-200 bg-surface"
            >
              <MapPin className="w-10 h-10 text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Destinations internationales</h3>
              <p className="text-gray-600">
                De nouvelles destinations hors du Cameroun seront ajoutées progressivement. Revenez bientôt !
              </p>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Destinations
