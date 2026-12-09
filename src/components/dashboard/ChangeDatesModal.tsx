import { useState } from 'react'
import { X } from 'lucide-react'
import { Booking, useBookings } from '../../context/BookingsContext'
import { toInputDate, todayInput } from '../../lib/format'

// Modification des dates d'une réservation par le voyageur. Le prix est
// recalculé côté serveur ; une réservation déjà payée ne peut pas coûter
// plus cher en ligne (le serveur renvoie alors un message explicite).
const ChangeDatesModal = ({ booking, onClose }: { booking: Booking; onClose: () => void }) => {
  const { changeBookingDates } = useBookings()
  const [checkIn, setCheckIn] = useState(toInputDate(booking.checkIn))
  const [checkOut, setCheckOut] = useState(toInputDate(booking.checkOut))
  const [guests, setGuests] = useState(booking.guests)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    setError(null)
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("La date de départ doit être après la date d'arrivée.")
      return
    }
    setSaving(true)
    const result = await changeBookingDates(booking.id, { checkIn, checkOut, guests })
    setSaving(false)
    if (result.success) onClose()
    else setError(result.error ?? 'Modification impossible.')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600" aria-label="Fermer">
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-bold text-gray-900 mb-1">Modifier les dates</h2>
        <p className="text-sm text-gray-600 mb-5">{booking.propertyTitle}</p>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Arrivée</label>
            <input type="date" min={todayInput()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="input" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Départ</label>
            <input type="date" min={checkIn} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="input" />
          </div>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Voyageurs</label>
          <input type="number" min={1} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))} className="input" />
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Le prix est recalculé selon les nouvelles dates. Si la réservation est déjà payée et que le nouveau prix est inférieur, la différence vous est remboursée.
        </p>
        {error && <p className="text-sm text-accent mb-3">{error}</p>}
        <button onClick={submit} disabled={saving} className="btn-primary w-full disabled:opacity-60">
          {saving ? 'Enregistrement…' : 'Valider les nouvelles dates'}
        </button>
      </div>
    </div>
  )
}

export default ChangeDatesModal
