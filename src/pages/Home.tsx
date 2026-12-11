import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Shield,
  Heart,
  Star,
  MapPin,
  Users,
  Home as HomeIcon,
  Sparkles,
  Award,
  Building2,
  Calendar,
  CalendarClock,
  Settings,
  ShieldCheck,
  Quote,
  ArrowRight
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import PropertyCard from '../components/PropertyCard'
import { apiFetch } from '../lib/api'
import { Property } from '../types'
import { useFavorites } from '../context/FavoritesContext'
import { useLanguage } from '../context/LanguageContext'

const HERO_SUBTITLE_KEYS = [
  'home.heroSubtitle',
  'home.heroSubtitle2',
  'home.heroSubtitle3',
  'home.heroSubtitle4',
  'home.heroSubtitle5',
  'home.heroSubtitle6',
  'home.heroSubtitle7',
  'home.heroSubtitle8',
  'home.heroSubtitle9',
  'home.heroSubtitle10',
]

const Home = () => {
  const { isFavorite, toggleFavorite } = useFavorites()
  const { t } = useLanguage()
  const [subtitleIndex, setSubtitleIndex] = useState(0)

  // Change le sous-titre du hero toutes les 5 s, au hasard, sans répéter le précédent.
  useEffect(() => {
    const id = window.setInterval(() => {
      setSubtitleIndex((prev) => {
        const next = Math.floor(Math.random() * (HERO_SUBTITLE_KEYS.length - 1))
        return next >= prev ? next + 1 : next
      })
    }, 5000)
    return () => window.clearInterval(id)
  }, [])

  const [featuredProperties, setFeaturedProperties] = useState<Property[]>([])
  const [loadingProperties, setLoadingProperties] = useState(true)

  useEffect(() => {
    apiFetch<{ properties: Property[] }>('/properties')
      .then((data) => setFeaturedProperties(data.properties.filter((p) => p.featured).slice(0, 3)))
      .catch(() => setFeaturedProperties([]))
      .finally(() => setLoadingProperties(false))
  }, [])

  const stats = [
    { icon: HomeIcon, value: '10,000+', label: 'Hébergements' },
    { icon: Users, value: '50,000+', label: 'Voyageurs satisfaits' },
    { icon: MapPin, value: '500+', label: 'Destinations' },
    { icon: Award, value: '4.8/5', label: 'Note moyenne' }
  ]

  const features = [
    { icon: Shield, title: 'Sécurité garantie', description: 'Tous nos hébergements sont vérifiés et nos paiements sont sécurisés' },
    { icon: Heart, title: 'Service personnalisé', description: 'Une équipe dédiée pour vous accompagner avant, pendant et après votre séjour' },
    { icon: Star, title: 'Qualité premium', description: 'Sélection rigoureuse des meilleures propriétés pour des séjours inoubliables' }
  ]

  const mainServices = [
    { icon: Calendar, title: 'Short-Term Rentals', description: 'Séjours courte durée, clés en main.' },
    { icon: CalendarClock, title: 'Long-Term Rentals', description: 'Locations longue durée pour expatriés et professionnels.' },
    { icon: Settings, title: 'Property Management', description: 'Gestion complète de votre bien, du calendrier à l\'entretien.' },
    { icon: ShieldCheck, title: 'Travel Insurance', description: 'Une assurance voyage pour partir l\'esprit tranquille.' },
  ]

  const popularDestinations = [
    { city: 'Douala', image: 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg' },
    { city: 'Yaoundé', image: 'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg' },
    { city: 'Kribi', image: 'https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg' },
    { city: 'Limbé', image: 'https://images.pexels.com/photos/1174732/pexels-photo-1174732.jpeg' },
  ]

  const testimonials = [
    {
      name: 'Sophie M.',
      text: 'Un séjour à Kribi organisé de A à Z, sans stress. L\'équipe a répondu à toutes mes questions sur WhatsApp en quelques minutes.',
      rating: 5,
    },
    {
      name: 'Thomas D.',
      text: 'En tant qu\'hôte, la gestion locative proposée par HomeSweetLoc m\'a fait gagner un temps précieux sur mes deux propriétés à Douala.',
      rating: 5,
    },
    {
      name: 'Amara N.',
      text: 'Réservation simple, hébergement conforme aux photos, et un accueil chaleureux. Je recommande sans hésiter.',
      rating: 4,
    },
  ]

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 blur-[2px]"
          style={{ backgroundImage: "url('/images/hero-villa.jpg')" }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-black/40" aria-hidden="true" />
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 50% 35%, rgba(0,0,0,0.45) 0%, transparent 65%)' }}
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl md:text-6xl font-bold text-white mb-6 [text-shadow:0_2px_12px_rgba(0,0,0,0.6)]"
            >
              {t('home.heroTitlePrefix')}{' '}
              <span className="text-gradient [text-shadow:none] drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]">{t('home.heroTitleHighlight')}</span>
              <br />
              {t('home.heroTitleSuffix')}
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid text-xl text-white max-w-3xl mx-auto mb-8 [text-shadow:0_1px_8px_rgba(0,0,0,0.7)]"
            >
              {/* Copies invisibles empilées : la hauteur suit le texte le plus long, la mise en page ne saute pas. */}
              {HERO_SUBTITLE_KEYS.map((key) => (
                <p key={key} aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {t(key)}
                </p>
              ))}
              <AnimatePresence mode="wait">
                <motion.p
                  key={subtitleIndex}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4 }}
                  aria-live="polite"
                  className="col-start-1 row-start-1 self-center"
                >
                  {t(HERO_SUBTITLE_KEYS[subtitleIndex])}
                </motion.p>
              </AnimatePresence>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4"
            >
              <Link to="/properties" className="btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap text-base sm:text-lg px-6 sm:px-8 py-4">
                <Search className="w-5 h-5 shrink-0" />
                {t('home.exploreCta')}
              </Link>
              <Link to="/about" className="btn-outline inline-flex items-center justify-center whitespace-nowrap text-base sm:text-lg px-6 sm:px-8 py-4 bg-white/10 backdrop-blur-sm !text-white !border-white hover:!bg-white hover:!text-gray-900">
                {t('home.learnMoreCta')}
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            <SearchBar className="max-w-5xl mx-auto" />
          </motion.div>
        </div>

      </section>

      <section className="py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center space-x-2 mb-4">
              <Building2 className="w-6 h-6 text-secondary" />
              <span className="text-secondary font-semibold">Qui sommes-nous</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Real Estate | Travel | Property Management
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed mb-4">
              HomeSweetLoc accompagne voyageurs et propriétaires au Cameroun et à l'international :
              location de courte et longue durée, gestion locative complète et assurance voyage,
              le tout avec un accompagnement humain disponible sur WhatsApp.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed mb-6 italic">
              Discover Comfort. Experience Excellence.
            </p>
            <Link to="/about" className="inline-flex items-center space-x-2 text-primary font-semibold hover:space-x-3 transition-all duration-200">
              <span>En savoir plus sur nous</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 gap-4"
          >
            {mainServices.map((service) => (
              <Link
                key={service.title}
                to="/services"
                className="card p-5 hover:shadow-xl transition-all duration-300"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center mb-3">
                  <service.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-semibold text-gray-900 text-sm mb-1">{service.title}</h3>
                <p className="text-xs text-gray-600">{service.description}</p>
              </Link>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-8 h-8 text-white" />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="flex items-center justify-center space-x-2 mb-4"
            >
              <Sparkles className="w-6 h-6 text-secondary" />
              <span className="text-secondary font-semibold">Sélection premium</span>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Hébergements mis en avant
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-2xl mx-auto"
            >
              Découvrez notre sélection d'hébergements d'exception, choisis pour leur qualité et leur charme unique.
            </motion.p>
          </div>

          {loadingProperties ? (
            <div className="flex justify-center py-12">
              <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredProperties.map((property, index) => (
                <motion.div
                  key={property.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <PropertyCard
                    property={property}
                    onToggleFavorite={toggleFavorite}
                    isFavorite={isFavorite(property.id)}
                  />
                </motion.div>
              ))}
            </div>
          )}

          <div className="text-center mt-12">
            <Link to="/properties" className="btn-primary text-lg px-8 py-4">
              Voir tous les hébergements
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Destinations populaires
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-2xl mx-auto"
            >
              Du Cameroun au reste du monde, découvrez où HomeSweetLoc vous emmène.
            </motion.p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {popularDestinations.map((destination, index) => (
              <motion.div
                key={destination.city}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Link
                  to={`/properties?location=${encodeURIComponent(destination.city)}`}
                  className="relative block h-40 rounded-2xl overflow-hidden group"
                >
                  <img
                    src={destination.image}
                    alt={destination.city}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute bottom-3 left-3 text-white font-bold">{destination.city}</span>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link to="/destinations" className="inline-flex items-center space-x-2 text-primary font-semibold hover:space-x-3 transition-all duration-200">
              <span>Voir toutes les destinations</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Pourquoi choisir HomeSweetLoc ?
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              viewport={{ once: true }}
              className="text-xl text-gray-600 max-w-2xl mx-auto"
            >
              Nous nous engageons à vous offrir la meilleure expérience de réservation d'hébergement.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8 text-center hover:shadow-2xl transition-all duration-300"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
            >
              Ce que disent nos voyageurs
            </motion.h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8"
              >
                <Quote className="w-8 h-8 text-secondary/40 mb-4" />
                <p className="text-gray-600 leading-relaxed mb-6">{testimonial.text}</p>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">{testimonial.name}</span>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < testimonial.rating ? 'text-secondary fill-secondary' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 gradient-bg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Prêt à vivre votre prochaine aventure ?
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Rejoignez des milliers de voyageurs qui ont déjà trouvé leur hébergement idéal sur HomeSweetLoc.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
              <Link to="/register" className="bg-white text-primary px-8 py-4 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl">
                Créer un compte gratuit
              </Link>
              <Link to="/properties" className="border-2 border-white text-white px-8 py-4 rounded-xl font-semibold hover:bg-white hover:text-primary transition-all duration-200">
                Parcourir les hébergements
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

export default Home
