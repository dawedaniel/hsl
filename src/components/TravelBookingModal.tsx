import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Check } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { formatPrice, formatDate, todayInput } from '../lib/format'
import { TravelBooking, TravelOffer } from '../types'
import { PaymentProvider } from '../context/BookingsContext'
import PaymentForm from './PaymentForm'

interface Props {
  offer: TravelOffer
  initialDate: string
  initialEndDate?: string
  initialQuantity?: number
  onClose: () => void
}

const daysBetween = (a: string, b: string) =>
  a && b ? Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000) : 0

// Réservation d'une offre voyage (vol, voiture, taxi, activité) avec
// paiement immédiat. Le montant affiché est indicatif : le serveur le
// recalcule à l'identique (remise HomeSweet Club comprise).
const TravelBookingModal = ({ offer, initialDate, initialEndDate = '', initialQuantity = 1, onClose }: Props) => {
  const [startDate, setStartDate] = useState(initialDate || todayInput())
  const [endDate, setEndDate] = useState(initialEndDate)
  const [quantity, setQuantity] = useState(initialQuantity)
  const [pickupLocation, setPickupLocation] = useState(offer.kind === 'taxi' ? offer.city : '')
  const [dropoffLocation, setDropoffLocation] = useState('')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booking, setBooking] = useState<TravelBooking | null>(null)

  const unit = offer.memberPrice ?? offer.price
  const days = daysBetween(startDate, endDate)
  const estimate =
    offer.kind === 'car' ? unit * Math.max(days, 0) : offer.kind === 'taxi' ? unit : unit * quantity

  const quantityLabel =
    offer.kind === 'flight' ? 'Passagers' : offer.kind === 'taxi' ? 'Passagers' : offer.kind === 'attraction' ? 'Billets' : ''
  const maxQuantity = offer.kind === 'taxi' ? offer.capacity : 9

  const handlePay = async (input: { provider: PaymentProvider; phone?: string; card?: { number: string; expiry: string; cvc: string } }) => {
    setError(null)
    if (offer.kind === 'car' && days <= 0) {
      setError('La date de restitution doit être après la date de prise en charge.')
      return
    }
    setSubmitting(true)
    try {
      const data = await apiFetch<{ booking: TravelBooking }>('/travel/bookings', {
        method: 'POST',
        auth: true,
        body: {
          offerId: offer.id,
          startDate,
          endDate: offer.kind === 'car' ? endDate : undefined,
          quantity,
          pickupLocation,
          dropoffLocation,
          details,
          ...input,
        },
      })
      setBooking(data.booking)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'La réservation a échoué.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600" aria-label="Fermer">
          <X className="w-5 h-5" />
        </button>

        {booking ? (
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Réservation confirmée</h2>
            <p className="text-gray-600 mb-1">Référence : <span className="font-mono font-semibold">{booking.reference}</span></p>
            <p className="text-gray-600 mb-6">
              {booking.title} · {formatDate(booking.startDate)} · {formatPrice(booking.total)}
            </p>
            <Link to="/dashboard?tab=trips" className="btn-primary inline-block">Voir mes voyages</Link>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-bold text-gray-900 mb-1">{offer.title}</h2>
            <p className="text-sm text-gray-600 mb-5">{offer.company}{offer.category ? ` · ${offer.category}` : ''}</p>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className={offer.kind === 'car' ? '' : 'col-span-2 sm:col-span-1'}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {offer.kind === 'car' ? 'Prise en charge' : offer.kind === 'flight' ? 'Date du vol' : 'Date'}
                </label>
                <input type="date" min={todayInput()} value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" />
              </div>
              {offer.kind === 'car' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Restitution</label>
                  <input type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input" />
                </div>
              ) : (
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{quantityLabel}</label>
                  <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="input">
                    {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {offer.kind === 'car' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lieu de retrait</label>
                  <input value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} placeholder={`Agence ${offer.city}, aéroport…`} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lieu de dépôt</label>
                  <input
                    value={dropoffLocation}
                    onChange={(e) => setDropoffLocation(e.target.value)}
                    placeholder={offer.flexibleDropoff ? 'Autre ville possible' : 'Même agence'}
                    disabled={!offer.flexibleDropoff}
                    className="input disabled:bg-gray-50"
                  />
                </div>
              </div>
            )}

            {offer.kind === 'taxi' && (
              <div className="grid grid-cols-1 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adresse d'arrivée</label>
                  <input value={dropoffLocation} onChange={(e) => setDropoffLocation(e.target.value)} placeholder="Hôtel, adresse…" className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">N° de vol et heure d'arrivée</label>
                  <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="ex. AW123 — 14:30" className="input" />
                </div>
              </div>
            )}

            {offer.kind === 'flight' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom(s) des passagers</label>
                <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Tels qu'inscrits sur le passeport" className="input" />
              </div>
            )}

            <div className="bg-gray-50 rounded-xl p-4 mb-5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">
                  {offer.kind === 'car'
                    ? `${formatPrice(unit)} × ${Math.max(days, 0)} jour${days > 1 ? 's' : ''}`
                    : offer.kind === 'taxi'
                      ? 'Prix du trajet (véhicule)'
                      : `${formatPrice(unit)} × ${quantity}`}
                </span>
                <span className="font-bold text-primary">{formatPrice(estimate)}</span>
              </div>
              {offer.memberPrice && <p className="text-xs text-secondary mt-1">Prix membre HomeSweet Club appliqué.</p>}
              <p className={`text-xs mt-1 ${offer.freeCancellation ? 'text-green-700' : 'text-gray-500'}`}>
                {offer.freeCancellation ? "Annulation gratuite jusqu'à 24 h avant." : 'Non remboursable.'}
              </p>
            </div>

            <PaymentForm amount={estimate} submitting={submitting} error={error} onSubmit={handlePay} />
          </>
        )}
      </div>
    </div>
  )
}

export default TravelBookingModal
