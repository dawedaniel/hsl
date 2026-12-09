import { motion } from 'framer-motion'

const sections = [
  { title: '1. Objet', content: 'Les présentes conditions générales d\'utilisation régissent l\'accès et l\'utilisation de la plateforme HomeSweetLoc, qui met en relation des voyageurs et des hôtes proposant des hébergements à la location.' },
  { title: '2. Création de compte', content: 'Pour réserver ou publier une annonce, vous devez créer un compte avec des informations exactes et à jour. Vous êtes responsable de la confidentialité de vos identifiants.' },
  { title: '3. Réservations', content: 'Toute demande de réservation effectuée via la plateforme constitue une proposition de contrat entre le voyageur et l\'hôte. HomeSweetLoc agit en tant qu\'intermédiaire et n\'est pas partie au contrat de location.' },
  { title: '4. Annulation', content: 'Les conditions d\'annulation sont propres à chaque hébergement et sont précisées sur la page de l\'annonce avant toute réservation.' },
  { title: '5. Responsabilités', content: 'HomeSweetLoc s\'efforce de vérifier les annonces publiées mais ne saurait être tenu responsable de l\'exactitude totale des informations fournies par les hôtes.' },
  { title: '6. Modification des conditions', content: 'HomeSweetLoc se réserve le droit de modifier les présentes conditions à tout moment. Les utilisateurs seront informés de toute modification substantielle.' }
]

const Terms = () => {
  return (
    <div className="min-h-screen bg-surface py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
        >
          Conditions d'utilisation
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

export default Terms
