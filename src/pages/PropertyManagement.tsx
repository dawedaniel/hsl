import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Settings, Calendar, MessageCircle, BarChart3 } from 'lucide-react'

const services = [
  { icon: Calendar, title: 'Gestion du calendrier', description: 'Synchronisation automatique des disponibilités sur toutes vos annonces.' },
  { icon: MessageCircle, title: 'Réponse aux voyageurs', description: 'Notre équipe répond en votre nom aux demandes et questions des voyageurs.' },
  { icon: BarChart3, title: 'Optimisation des tarifs', description: 'Ajustement dynamique de vos prix selon la saison et la demande.' },
  { icon: Settings, title: 'Suivi personnalisé', description: 'Un interlocuteur dédié pour vous accompagner au quotidien.' }
]

const PropertyManagement = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Gestion locative <span className="text-gradient">clé en main</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 mb-8"
          >
            Confiez la gestion quotidienne de votre hébergement à notre équipe et profitez de vos revenus locatifs sans contrainte.
          </motion.p>
          <Link to="/contact" className="btn-primary text-lg px-8 py-4">Demander un devis</Link>
        </div>
      </section>

      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {services.map((service, index) => (
              <motion.div
                key={service.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mb-4">
                  <service.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{service.title}</h3>
                <p className="text-gray-600">{service.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default PropertyManagement
