import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, TrendingUp, Shield, Clock, Check } from 'lucide-react'

const steps = [
  { title: 'Créez votre annonce', description: 'Ajoutez photos, description et équipements de votre hébergement en quelques minutes.' },
  { title: 'Fixez vos tarifs', description: 'Définissez vos prix et vos disponibilités librement, modifiables à tout moment.' },
  { title: 'Accueillez vos voyageurs', description: 'Recevez des demandes de réservation et échangez directement avec vos futurs hôtes.' }
]

const benefits = [
  { icon: TrendingUp, title: 'Revenus complémentaires', description: 'Rentabilisez votre bien en le louant quand vous ne l\'utilisez pas.' },
  { icon: Shield, title: 'Hôtes protégés', description: 'Vérification des profils voyageurs et support dédié en cas de litige.' },
  { icon: Clock, title: 'Flexibilité totale', description: 'Vous choisissez vos dates de disponibilité et vos conditions d\'annulation.' }
]

const BecomeHost = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Devenez hôte sur <span className="text-gradient">HomeSweetLoc</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 mb-8"
          >
            Partagez votre bien et générez des revenus en toute simplicité, en gardant le contrôle sur vos conditions.
          </motion.p>
          <Link to="/register" className="btn-primary text-lg px-8 py-4">Publier mon annonce</Link>
        </div>
      </section>

      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Comment ça marche ?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8 text-center"
              >
                <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-lg">
                  {index + 1}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-gray-600">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit) => (
              <div key={benefit.title} className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <benefit.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">{benefit.title}</h3>
                  <p className="text-gray-600 text-sm">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 gradient-bg">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Home className="w-12 h-12 text-white mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-6">Prêt à accueillir vos premiers voyageurs ?</h2>
          <Link to="/register" className="bg-white text-primary px-8 py-4 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl inline-flex items-center space-x-2">
            <Check className="w-5 h-5" />
            <span>Créer mon compte hôte</span>
          </Link>
        </div>
      </section>
    </div>
  )
}

export default BecomeHost
