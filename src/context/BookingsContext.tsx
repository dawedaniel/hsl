import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { apiFetch, ApiError } from '../lib/api'
import { useAuth } from './AuthContext'

export type PaymentProvider = 'mtn_momo' | 'orange_money' | 'card'
export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed'
export type RefundStatus = 'none' | 'requested' | 'refunded'

export interface Booking {
  id: string
  reference?: string
  discount?: number
  discountDetails?: string | null
  ratePlan?: 'flexible' | 'non_refundable'
  freeCancellation?: boolean
  perks?: string[]
  confirmedAt?: string | null
  paidAt?: string | null
  cancelledAt?: string | null
  modifiedAt?: string | null
  propertyId: string
  propertyTitle: string
  propertyLocation: string
  propertyImage: string
  checkIn: string
  checkOut: string
  guests: number
  subtotal: number
  serviceFee: number
  total: number
  status: 'pending' | 'confirmed' | 'cancelled'
  paymentStatus: PaymentStatus
  refundStatus: RefundStatus
  instantBook: boolean
  createdAt: string
}

interface NewBooking {
  propertyId: string
  checkIn: string
  checkOut: string
  guests: number
  ratePlan?: 'flexible' | 'non_refundable'
}

interface ChangeDatesInput {
  checkIn: string
  checkOut: string
  guests?: number
}

interface PaymentInput {
  bookingId: string
  provider: PaymentProvider
  phone?: string
  card?: { number: string; expiry: string; cvc: string }
}

interface BookingResult {
  success: boolean
  booking?: Booking
  error?: string
}

interface PaymentResult {
  success: boolean
  error?: string
}

interface BookingsContextValue {
  myBookings: Booking[]
  loading: boolean
  addBooking: (input: NewBooking) => Promise<BookingResult>
  payForBooking: (input: PaymentInput) => Promise<PaymentResult>
  cancelBooking: (bookingId: string) => Promise<BookingResult>
  changeBookingDates: (bookingId: string, input: ChangeDatesInput) => Promise<BookingResult>
}

const BookingsContext = createContext<BookingsContextValue | undefined>(undefined)

export const BookingsProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth()
  const [myBookings, setMyBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) {
      setMyBookings([])
      return
    }
    setLoading(true)
    apiFetch<{ bookings: Booking[] }>('/bookings/mine', { auth: true })
      .then((data) => setMyBookings(data.bookings))
      .catch(() => setMyBookings([]))
      .finally(() => setLoading(false))
  }, [user])

  const addBooking = async (input: NewBooking): Promise<BookingResult> => {
    try {
      const data = await apiFetch<{ booking: Booking }>('/bookings', {
        method: 'POST',
        body: input,
        auth: true,
      })
      setMyBookings((prev) => [data.booking, ...prev])
      return { success: true, booking: data.booking }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Une erreur est survenue.'
      return { success: false, error: message }
    }
  }

  // Déclenche le paiement (simulé) d'une réservation déjà créée. En cas de
  // succès, la réservation passe à status "confirmed" / paymentStatus "paid"
  // côté serveur ; on reflète ce changement localement.
  const payForBooking = async (input: PaymentInput): Promise<PaymentResult> => {
    try {
      await apiFetch('/payments', {
        method: 'POST',
        body: input,
        auth: true,
      })
      setMyBookings((prev) =>
        prev.map((booking) =>
          booking.id === input.bookingId
            ? { ...booking, status: 'confirmed', paymentStatus: 'paid', paidAt: new Date().toISOString(), confirmedAt: booking.confirmedAt ?? new Date().toISOString() }
            : booking
        )
      )
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Le paiement a échoué.'
      return { success: false, error: message }
    }
  }

  // Annulation par le voyageur lui-même (selon conditions vérifiées côté
  // serveur : délai avant l'arrivée, statut actuel...).
  const cancelBooking = async (bookingId: string): Promise<BookingResult> => {
    try {
      const data = await apiFetch<{ booking: Booking }>(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
        auth: true,
      })
      setMyBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)))
      return { success: true, booking: data.booking }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Impossible d'annuler cette réservation."
      return { success: false, error: message }
    }
  }

  // Modification des dates par le voyageur (prix recalculé côté serveur).
  const changeBookingDates = async (bookingId: string, input: ChangeDatesInput): Promise<BookingResult> => {
    try {
      const data = await apiFetch<{ booking: Booking }>(`/bookings/${bookingId}/change-dates`, {
        method: 'POST',
        body: input,
        auth: true,
      })
      setMyBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)))
      return { success: true, booking: data.booking }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Impossible de modifier les dates.'
      return { success: false, error: message }
    }
  }

  return (
    <BookingsContext.Provider value={{ myBookings, loading, addBooking, payForBooking, cancelBooking, changeBookingDates }}>
      {children}
    </BookingsContext.Provider>
  )
}

export const useBookings = (): BookingsContextValue => {
  const ctx = useContext(BookingsContext)
  if (!ctx) throw new Error('useBookings doit être utilisé dans un BookingsProvider')
  return ctx
}
