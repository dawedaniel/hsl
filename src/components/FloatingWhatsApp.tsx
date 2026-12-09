import { MessageCircle } from 'lucide-react'
import { whatsappLink } from '../lib/whatsapp'

// Bouton flottant visible sur tout le site pour un contact WhatsApp immédiat,
// comme le demandent les standards d'agences immobilières/touristiques.
const FloatingWhatsApp = () => {
  return (
    <a
      href={whatsappLink('Bonjour, j\'aimerais avoir des informations sur vos hébergements.')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter sur WhatsApp"
      className="fixed bottom-6 right-6 z-40 w-14 h-14 bg-[#25D366] rounded-full shadow-xl flex items-center justify-center hover:scale-110 transition-transform duration-200"
    >
      <MessageCircle className="w-7 h-7 text-white" />
    </a>
  )
}

export default FloatingWhatsApp
