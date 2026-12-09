import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plane, CarFront, Car, Ticket, XCircle } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDate, formatPrice } from '../../lib/format'
import { TravelBooking, TravelKind } from '../../types'

const KIND_META: Record<TravelKind, { label: string; icon: typeof Plane }> = {
  flight: { label: 'Vol', icon: Plane },
  car: { label: 'Location de voiture', icon: CarFront },
  taxi: { label: 'Taxi aéroport', icon: Car },
  attraction: { label: 'Activité', icon: Ticket },
}

// Réservations voyage du voyageur (vols, voitures, taxis, activités).
const TravelTrips = ({ onCountChange }: { onCountChange?: (n: number) => void }) => {
  const [bookings, setBookings] = useState<TravelBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<{ bookings: TravelBooking[] }>('/travel/bookings/mine', { auth: true })
      .then((d) => {
        setBookings(d.bookings)
        onCountChange?.(d.bookings.length)
      })
      .catch(() => setBookings([]))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cancel = async (b: TravelBooking) => {
    const message = b.freeCancellation
      ? 'Annuler cette réservation ? Elle sera remboursée.'
      : 'Annuler cette réservation ? Elle n’est pas remboursable.'
    if (!window.confirm(message)) return
    setCancelling(b.id)
    setError(null)
    try {
      const d = await apiFetch<{ booking: TravelBooking }>(`/travel/bookings/${b.id}/cancel`, { method: 'POST', auth: true })
      setBookings((prev) => prev.map((x) => (x.id === b.id ? d.booking : x)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Annulation impossible.")
    } finally {
      setCancelling(null)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Mes voyages</h2>
      {error && <p className="text-sm text-accent mb-4">{error}</p>}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : bookings.length === 0 ? (
        <p className="text-gray-600">
          Aucun vol, voiture, taxi ou activité réservé.{' '}
          <Link to="/flights" className="text-primary hover:underline">Réserver un voyage</Link>
        </p>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const meta = KIND_META[b.kind]
            return (
              <div key={b.id} className="p-4 bg-gray-50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <meta.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{b.title}</p>
                    <p className="text-sm text-gray-600">
                      {meta.label} · {b.company} · {formatDate(b.startDate)}
                      {b.endDate ? ` → ${formatDate(b.endDate)}` : ''}
                      {b.departTime ? ` · ${b.departTime}` : ''}
                      {b.kind !== 'car' ? ` · ${b.quantity} pers.` : ''}
                    </p>
                    {(b.pickupLocation || b.dropoffLocation) && (
                      <p className="text-xs text-gray-500">
                        {b.pickupLocation ? `Retrait : ${b.pickupLocation}` : ''}
                        {b.pickupLocation && b.dropoffLocation ? ' · ' : ''}
                        {b.dropoffLocation ? `Dépôt / arrivée : ${b.dropoffLocation}` : ''}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 font-mono mt-1">Réf. {b.reference}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{formatPrice(b.total)}</p>
                  {b.discount > 0 && <p className="text-xs text-secondary">dont -{formatPrice(b.discount)} HomeSweet Club</p>}
                  <span
                    className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-medium ${
                      b.status === 'confirmed' ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100'
                    }`}
                  >
                    {b.status === 'confirmed' ? 'Confirmée · payée' : 'Annulée'}
                  </span>
                  {b.refundStatus !== 'none' && (
                    <p className="text-xs text-secondary mt-1">{b.refundStatus === 'refunded' ? 'Remboursée' : 'Remboursement en cours'}</p>
                  )}
                  {b.status === 'confirmed' && (
                    <button
                      onClick={() => cancel(b)}
                      disabled={cancelling === b.id}
                      className="mt-2 inline-flex items-center gap-1 text-sm text-accent hover:text-accent/80 disabled:opacity-60"
                    >
                      <XCircle className="w-4 h-4" /> Annuler
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TravelTrips
