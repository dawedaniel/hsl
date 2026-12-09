import { motion } from 'framer-motion'

const sections = [
  { title: 'Données collectées', content: 'Nous collectons les informations que vous nous fournissez directement (nom, email, préférences de recherche) ainsi que certaines données techniques liées à votre utilisation du site.' },
  { title: 'Utilisation des données', content: 'Vos données servent à gérer votre compte, faciliter vos réservations, améliorer nos services et vous contacter en cas de besoin concernant votre séjour.' },
  { title: 'Partage des données', content: 'Vos informations ne sont partagées qu\'avec l\'hôte concerné dans le cadre d\'une réservation, ou avec nos prestataires techniques strictement nécessaires au fonctionnement du service.' },
  { title: 'Vos droits', content: 'Conformément à la réglementation en vigueur, vous disposez d\'un droit d\'accès, de rectification et de suppression de vos données personnelles. Contactez-nous pour exercer ces droits.' },
  { title: 'Cookies', content: 'Le site utilise des cookies pour améliorer votre expérience de navigation et réaliser des statistiques de fréquentation anonymisées.' }
]

const Privacy = () => {
  return (
    <div className="min-h-screen bg-surface py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
        >
          Politique de confidentialité
        </motion.h1>
        <p className="text-gray-600 mb-10">Dernière mise à jour : {new Date().getFullYear()}</p>

        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-8">
          {sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-bold text-gray-900 mb-2">{section.title}</h2>
              <p className="text-gray-600 leading-relaxed">{section.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Privacy
