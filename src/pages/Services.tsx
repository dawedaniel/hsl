import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Calendar,
  CalendarClock,
  Settings,
  ShieldCheck,
  ConciergeBell,
  Plane,
  Hotel,
  LifeBuoy,
  Compass,
} from 'lucide-react'

interface Service {
  icon: typeof Calendar
  title: string
  description: string
  href?: string
  comingSoon?: boolean
}

const mainServices: Service[] = [
  {
    icon: Calendar,
    title: 'Short-Term Rentals',
    description: "Locations de courte durée pour vos séjours touristiques ou professionnels : appartements, villas et bungalows prêts à accueillir.",
    href: '/properties?rentalType=short_term',
  },
  {
    icon: CalendarClock,
    title: 'Long-Term Rentals',
    description: "Locations de longue durée pour les expatriés, professionnels en mission ou familles en installation durable.",
    href: '/properties?rentalType=long_term',
  },
  {
    icon: Settings,
    title: 'Property Management',
    description: "Nous gérons votre bien au quotidien : calendrier, communication avec les voyageurs, entretien et optimisation des revenus.",
    href: '/property-management',
  },
  {
    icon: ShieldCheck,
    title: 'Travel Insurance',
    description: "Une assurance voyage pour partir l'esprit tranquille : annulation, assistance médicale, bagages et responsabilité civile.",
    href: '/travel-insurance',
  },
]

const upcomingServices: Service[] = [
  {
    icon: ConciergeBell,
    title: 'Concierge Services',
    description: "Un service de conciergerie pour organiser votre séjour sur mesure : réservations, recommandations locales, assistance 24h/24.",
    comingSoon: true,
  },
  {
    icon: Plane,
    title: 'Airport Transfers',
    description: "Transferts aéroport fiables et confortables, à l'arrivée comme au départ.",
    comingSoon: true,
  },
  {
    icon: Hotel,
    title: 'Hotel Reservations',
    description: "Réservation d'hôtels partenaires pour compléter votre séjour, en complément de nos hébergements.",
    comingSoon: true,
  },
  {
    icon: LifeBuoy,
    title: 'Travel Assistance',
    description: "Une assistance dédiée avant et pendant votre voyage, pour répondre à toutes vos questions pratiques.",
    comingSoon: true,
  },
  {
    icon: Compass,
    title: 'Tourism & Excursions',
    description: "Excursions et activités touristiques organisées pour découvrir chaque destination comme un local.",
    comingSoon: true,
  },
]

const ServiceCard = ({ service, index }: { service: Service; index: number }) => {
  const content = (
    <>
      <div className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mb-4">
        <service.icon className="w-7 h-7 text-white" />
      </div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xl font-bold text-gray-900">{service.title}</h3>
        {service.comingSoon && (
          <span className="text-xs font-semibold text-secondary bg-secondary/10 px-2 py-1 rounded-full">
            Bientôt
          </span>
        )}
      </div>
      <p className="text-gray-600">{service.description}</p>
    </>
  )

  const className = 'card p-8 h-full'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
      viewport={{ once: true }}
    >
      {service.href ? (
        <Link to={service.href} className={`${className} block hover:shadow-2xl transition-all duration-300`}>
          {content}
        </Link>
      ) : (
        <div className={className}>{content}</div>
      )}
    </motion.div>
  )
}

const Services = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Nos <span className="text-gradient">services</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600"
          >
            Real Estate · Travel · Property Management — un accompagnement complet pour vos projets
            immobiliers et vos voyages.
          </motion.p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Nos services principaux</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {mainServices.map((service, index) => (
              <ServiceCard key={service.title} service={service} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Services à venir</h2>
          <p className="text-gray-600 mb-8">Nous enrichissons progressivement notre offre pour un accompagnement toujours plus complet.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {upcomingServices.map((service, index) => (
              <ServiceCard key={service.title} service={service} index={index} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default Services
