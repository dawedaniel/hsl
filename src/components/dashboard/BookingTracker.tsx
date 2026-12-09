import { Check, X } from 'lucide-react'
import { Booking } from '../../context/BookingsContext'
import { formatDateTime } from '../../lib/format'

// Suivi de la confirmation d'une réservation : demandée -> confirmée ->
// payée (ou annulée), avec la date de chaque étape.
const BookingTracker = ({ booking }: { booking: Booking }) => {
  const steps =
    booking.status === 'cancelled'
      ? [
          { label: 'Réservation créée', done: true, at: booking.createdAt },
          { label: 'Annulée', done: true, at: booking.cancelledAt ?? null, cancelled: true },
        ]
      : [
          { label: 'Réservation créée', done: true, at: booking.createdAt },
          {
            label: booking.instantBook ? 'Confirmée' : "Confirmée par l'hôte",
            done: booking.status === 'confirmed',
            at: booking.confirmedAt ?? null,
          },
          { label: 'Paiement reçu', done: booking.paymentStatus === 'paid', at: booking.paidAt ?? null },
        ]

  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
      {steps.map((step, i) => (
        <li key={step.label} className="flex items-center gap-2">
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center ${
              'cancelled' in step && step.cancelled
                ? 'bg-red-100 text-red-600'
                : step.done
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-400'
            }`}
          >
            {'cancelled' in step && step.cancelled ? <X className="w-3 h-3" /> : step.done ? <Check className="w-3 h-3" /> : i + 1}
          </span>
          <span className={step.done ? 'text-gray-800' : 'text-gray-400'}>
            {step.label}
            {step.done && step.at ? <span className="text-gray-400"> · {formatDateTime(step.at)}</span> : null}
          </span>
          {i < steps.length - 1 && <span className="w-6 border-t border-gray-300" />}
        </li>
      ))}
    </ol>
  )
}

export default BookingTracker
