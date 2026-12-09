import { Booking } from '../context/BookingsContext'

const statusLabel: Record<Booking['status'], string> = {
  pending: 'En attente de paiement',
  confirmed: 'Confirmée',
  cancelled: 'Annulée',
}

const paymentLabel: Record<Booking['paymentStatus'], string> = {
  unpaid: 'Non payée',
  pending: 'Paiement en cours',
  paid: 'Payée',
  failed: 'Paiement échoué',
}

// Génère un récapitulatif de réservation téléchargeable, entièrement côté
// client (pas de serveur de génération de PDF nécessaire). Le fichier est un
// texte simple, lisible et imprimable, qui fait office de confirmation.
export function downloadBookingConfirmation(booking: Booking): void {
  const lines = [
    'HOMESWEETLOC — CONFIRMATION DE RÉSERVATION',
    '==========================================',
    '',
    `Numéro de réservation : ${booking.id}`,
    `Hébergement : ${booking.propertyTitle}`,
    `Lieu : ${booking.propertyLocation}`,
    '',
    `Arrivée : ${new Date(booking.checkIn).toLocaleDateString('fr-FR')}`,
    `Départ : ${new Date(booking.checkOut).toLocaleDateString('fr-FR')}`,
    `Voyageurs : ${booking.guests}`,
    '',
    `Sous-total : ${booking.subtotal}€`,
    `Frais de service : ${booking.serviceFee}€`,
    `Total : ${booking.total}€`,
    '',
    `Statut de la réservation : ${statusLabel[booking.status] ?? booking.status}`,
    `Statut du paiement : ${paymentLabel[booking.paymentStatus] ?? booking.paymentStatus}`,
    ...(booking.refundStatus !== 'none'
      ? [`Remboursement : ${booking.refundStatus === 'refunded' ? 'Effectué' : 'En cours de traitement'}`]
      : []),
    '',
    `Réservé le ${new Date(booking.createdAt).toLocaleDateString('fr-FR')}`,
    '',
    'Merci de votre confiance — HomeSweetLoc',
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `confirmation-${booking.id}.txt`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
