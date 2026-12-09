import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Hotel, Truck, Plane, ShieldCheck, MessageCircle, UserPlus } from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'

interface PartnerTypeCard {
  icon: typeof Building2
  title: string
  description: string
}

// Page publique de présentation de l'espace partenaires. La création de
// compte se fait désormais via l'inscription classique (type de compte
// "Partenaire"), qui donne accès à un vrai tableau de bord (/partner).
const partnerTypes: PartnerTypeCard[] = [
  {
    icon: Building2,
    title: 'Agences immobilières',
    description: "Référencez vos biens en gestion locative ou en vente auprès d'une audience élargie.",
  },
  {
    icon: Hotel,
    title: 'Hôtels et résidences',
    description: "Complétez notre offre d'hébergements courte et longue durée avec vos établissements.",
  },
  {
    icon: Truck,
    title: 'Entreprises de transport',
    description: 'Proposez vos services de transfert aéroport et de location de véhicules à nos voyageurs.',
  },
  {
    icon: Plane,
    title: 'Agences de voyages',
    description: 'Co-construisons des offres combinées hébergement + voyage pour vos clients.',
  },
  {
    icon: ShieldCheck,
    title: "Partenaires d'assurance",
    description: 'Intégrez vos produits d\'assurance voyage directement dans le parcours de réservation.',
  },
]

const Partners = () => {
  return (
    <div className="min-h-screen">
      <section className="hero-pattern py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Devenez <span className="text-gradient">partenaire</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600"
          >
            HomeSweetLoc construit progressivement un écosystème de partenaires pour enrichir
            l'expérience de ses voyageurs et de ses propriétaires.
          </motion.p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {partnerTypes.map((partner, index) => (
              <motion.div
                key={partner.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                viewport={{ once: true }}
                className="card p-6 flex items-start space-x-4"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center flex-shrink-0">
                  <partner.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 mb-1">{partner.title}</h3>
                  <p className="text-gray-600 text-sm">{partner.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
            className="card p-8 text-center"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Un projet qui vous intéresse ?</h2>
            <p className="text-gray-600 mb-6">
              Créez votre compte partenaire pour accéder à votre tableau de bord, ou contactez notre équipe sur
              WhatsApp pour discuter d'un partenariat adapté à votre activité.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center space-x-2 btn-primary"
              >
                <UserPlus className="w-5 h-5" />
                <span>Créer mon compte partenaire</span>
              </Link>
              <a
                href={whatsappLink('Bonjour, je représente une entreprise intéressée par un partenariat avec HomeSweetLoc.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 bg-[#25D366] text-white px-6 py-3 rounded-xl font-semibold hover:brightness-95 transition-all duration-200"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Discuter sur WhatsApp</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}

export default Partners
