import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SupportChat from '../components/SupportChat'
import { motion } from 'framer-motion'
import { LifeBuoy, MessageCircle, Mail, Phone, ChevronDown, Search as SearchIcon, Calendar, CreditCard, XCircle, Home as HomeIcon } from 'lucide-react'

const channels = [
  { icon: MessageCircle, title: 'Chat en direct', description: 'Disponible 24h/7j depuis votre espace personnel.' },
  { icon: Mail, title: 'Email', description: 'Réponse sous 24h.', links: [{ label: 'contact@homesweetloc.com', href: 'mailto:contact@homesweetloc.com' }] },
  {
    icon: Phone,
    title: 'Téléphone',
    description: 'Du lundi au vendredi, 9h-18h.',
    links: [
      { label: '+237 655 60 60 73', href: 'tel:+237655606073' },
      { label: '+237 620 803 752', href: 'tel:+237620803752' },
      { label: '+237 679 275 907', href: 'tel:+237679275907' },
    ],
  }
]

interface FaqItem {
  question: string
  answer: string
}

interface FaqCategory {
  icon: typeof SearchIcon
  title: string
  items: FaqItem[]
}

// Centre d'aide : articles organisés par thème (recherche, réservation,
// paiements, annulations, problèmes liés au logement).
const faqCategories: FaqCategory[] = [
  {
    icon: SearchIcon,
    title: 'Recherche et disponibilité',
    items: [
      {
        question: "Comment trouver un hébergement disponible à mes dates ?",
        answer: "Renseignez votre destination, vos dates d'arrivée et de départ ainsi que le nombre de voyageurs sur la page Hébergements : seuls les logements réellement disponibles sur ces dates (ni déjà réservés, ni bloqués par l'hôte) s'affichent dans les résultats.",
      },
      {
        question: 'Quels filtres puis-je utiliser ?',
        answer: "Vous pouvez filtrer par prix, type de logement, nombre de chambres, durée du séjour (courte ou longue durée) et par équipements (Wi-Fi, piscine, climatisation, animaux admis, accessibilité PMR...).",
      },
      {
        question: 'Qu\'est-ce que le badge "Coup de cœur voyageurs" ?',
        answer: "Il met en avant les hébergements les mieux notés et disposant d'un nombre suffisant d'avis, pour vous aider à repérer les logements les plus fiables.",
      },
    ],
  },
  {
    icon: Calendar,
    title: 'Réservation',
    items: [
      {
        question: 'Quelle différence entre réservation instantanée et demande de réservation ?',
        answer: "Avec la réservation instantanée, vous payez directement et votre séjour est confirmé immédiatement. Si l'hôte n'a pas activé cette option, votre demande doit d'abord être confirmée par lui ; vous pourrez ensuite payer depuis votre tableau de bord.",
      },
      {
        question: "Puis-je poser une question à l'hôte avant de réserver ?",
        answer: "Oui : sur la fiche de chaque hébergement, le bouton \"Poser une question à l'hôte\" ouvre une discussion directe pour échanger sur le logement, les équipements ou l'arrivée.",
      },
      {
        question: 'Comment récupérer ma confirmation de réservation ?',
        answer: 'Une fois votre réservation confirmée, vous pouvez la télécharger depuis votre tableau de bord ou juste après le paiement.',
      },
    ],
  },
  {
    icon: CreditCard,
    title: 'Paiements',
    items: [
      {
        question: 'Quels moyens de paiement sont acceptés ?',
        answer: 'MTN Mobile Money, Orange Money et carte bancaire. Le paiement est centralisé et sécurisé sur la plateforme.',
      },
      {
        question: 'Quand suis-je débité ?',
        answer: "Vous n'êtes débité qu'au moment de confirmer le paiement, jamais avant. Pour une demande de réservation (non instantanée), le paiement n'est possible qu'après confirmation de l'hôte.",
      },
      {
        question: 'Que faire si mon paiement échoue ?',
        answer: "Vérifiez le numéro ou les informations de carte saisis et réessayez. Si le problème persiste, contactez notre support, votre réservation reste en attente sans qu'aucun montant ne soit prélevé.",
      },
    ],
  },
  {
    icon: XCircle,
    title: 'Annulations et remboursements',
    items: [
      {
        question: 'Comment annuler une réservation ?',
        answer: "Depuis votre tableau de bord, le bouton \"Annuler la réservation\" est disponible tant que l'arrivée est à plus de 24h. Passé ce délai, contactez le support.",
      },
      {
        question: "Suis-je remboursé automatiquement après une annulation ?",
        answer: "Si la réservation avait été payée, le remboursement passe en statut \"en cours\" et est traité par notre équipe ; vous êtes informé dès qu'il est effectué.",
      },
    ],
  },
  {
    icon: HomeIcon,
    title: 'Problèmes liés au logement',
    items: [
      {
        question: "Le logement ne correspond pas à l'annonce, que faire ?",
        answer: "Contactez l'hôte directement via la messagerie de l'hébergement, et signalez le problème à notre équipe support si la situation n'est pas résolue rapidement.",
      },
      {
        question: 'Comment signaler un problème pendant mon séjour ?',
        answer: "Utilisez le chat en direct ou le téléphone du support, disponibles 24h/7j, pour une assistance pendant votre séjour.",
      },
    ],
  },
]

const Support = () => {
  const { user } = useAuth()
  const [openItem, setOpenItem] = useState<string | null>(null)
  return (
    <div className="min-h-screen bg-surface py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <LifeBuoy className="w-14 h-14 text-primary mx-auto mb-6" />
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">Centre de support</h1>
          <p className="text-xl text-gray-600 mb-12">
            Besoin d'aide avec une réservation, une annonce ou votre compte ? Notre équipe est là pour vous.
          </p>
        </motion.div>

        <div className="mb-12 text-left">
          {user ? (
            <SupportChat title="Chat avec l'assistance (24h/24)" />
          ) : (
            <div className="bg-white rounded-2xl shadow-lg p-6 text-center">
              <p className="text-gray-700 mb-3">Connectez-vous pour discuter avec un conseiller, 24h/24.</p>
              <Link to="/login" state={{ from: '/support' }} className="btn-primary">Se connecter</Link>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {channels.map((channel, index) => (
            <motion.div
              key={channel.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-white rounded-2xl shadow-lg p-8 text-left"
            >
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                <channel.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{channel.title}</h3>
              {'links' in channel &&
                channel.links?.map((l) => (
                  <a key={l.href} href={l.href} className="block text-sm text-primary font-medium hover:underline">
                    {l.label}
                  </a>
                ))}
              <p className={`text-gray-600 text-sm${'links' in channel ? ' mt-1' : ''}`}>{channel.description}</p>
            </motion.div>
          ))}
        </div>

      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Questions fréquentes</h2>
        <div className="space-y-8 text-left mb-12">
          {faqCategories.map((category) => (
            <div key={category.title}>
              <div className="flex items-center space-x-2 mb-3">
                <category.icon className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-gray-900">{category.title}</h3>
              </div>
              <div className="bg-white rounded-2xl shadow-sm divide-y divide-gray-100">
                {category.items.map((item) => {
                  const itemKey = `${category.title}-${item.question}`
                  const isOpen = openItem === itemKey
                  return (
                    <div key={itemKey}>
                      <button
                        onClick={() => setOpenItem(isOpen ? null : itemKey)}
                        className="w-full flex items-center justify-between p-4 text-left"
                      >
                        <span className="font-medium text-gray-900 pr-4">{item.question}</span>
                        <ChevronDown
                          className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="px-4 pb-4 text-gray-600 text-sm leading-relaxed">{item.answer}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center pb-20">
          <Link to="/contact" className="btn-primary text-lg px-8 py-4">Contacter notre équipe</Link>
        </div>
      </div>
    </div>
  )
}

export default Support
