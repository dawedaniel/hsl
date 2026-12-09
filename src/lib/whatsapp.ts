// Construit un lien wa.me pour contacter l'équipe (ou réserver un
// hébergement précis) directement sur WhatsApp, sans passer par un SDK.
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '237655606073'

export function whatsappLink(message: string): string {
  const encoded = encodeURIComponent(message)
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`
}

export function propertyWhatsappLink(propertyTitle: string, location: string): string {
  return whatsappLink(
    `Bonjour, je suis intéressé(e) par l'hébergement "${propertyTitle}" (${location}) sur HomeSweetLoc. Est-il disponible ?`
  )
}
