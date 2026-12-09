import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Plane, HeartPulse, Luggage } from 'lucide-react'

const coverages = [
  { icon: Plane, title: 'Annulation de voyage', description: 'Remboursement en cas d\'annulation pour un motif couvert (maladie, accident...).' },
  { icon: HeartPulse, title: 'Assistance rapatriement', description: 'Prise en charge médicale et rapatriement en cas d\'urgence pendant le séjour.' },
  { icon: Luggage, title: 'Bagages', description: 'Indemnisation en cas de perte, vol ou détérioration de vos bagages.' },
  { icon: ShieldCheck, title: 'Responsabilité civile', description: 'Couverture des dommages accidentels causés au logement loué.' }
]

const TravelInsurance = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Voyagez <span className="text-gradient">l'esprit tranquille</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 mb-8"
          >
            Ajoutez une assurance voyage à votre réservation pour partir en toute sérénité.
          </motion.p>
          <Link to="/contact" className="btn-primary text-lg px-8 py-4">En savoir plus</Link>
        </div>
      </section>

      <section className="py-20 bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {coverages.map((coverage, index) => (
              <motion.div
                key={coverage.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="card p-8"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center mb-4">
                  <coverage.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{coverage.title}</h3>
                <p className="text-gray-600">{coverage.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default TravelInsurance
