import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Home, Calendar, Heart, ArrowRight, Shield, Download, XCircle, CreditCard, X, Plane, Bell, Headphones, Crown, CalendarClock, Gift } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { formatPrice } from '../lib/format'
import { Loyalty } from '../types'
import BookingTracker from '../components/dashboard/BookingTracker'
import ChangeDatesModal from '../components/dashboard/ChangeDatesModal'
import TravelTrips from '../components/dashboard/TravelTrips'
import PriceAlerts from '../components/dashboard/PriceAlerts'
import SupportChat from '../components/SupportChat'
import { useAuth } from '../context/AuthContext'
import { useBookings, Booking, PaymentProvider } from '../context/BookingsContext'
import { useFavorites } from '../context/FavoritesContext'
import { downloadBookingConfirmation } from '../lib/confirmation'
import PaymentForm from '../components/PaymentForm'

const getStatusColor = (status: string) => {
  switch (status) {
    case 'confirmed':
      return 'text-green-600 bg-green-100'
    case 'pending':
      return 'text-yellow-600 bg-yellow-100'
    case 'cancelled':
      return 'text-red-600 bg-red-100'
    default:
      return 'text-gray-600 bg-gray-100'
  }
}

// Pour un hébergement sans réservation instantanée, le statut "pending"
// signifie "en attente de confirmation de l'hôte" (pas encore de paiement
// possible) plutôt que "en attente de paiement".
const getStatusText = (booking: Booking) => {
  switch (booking.status) {
    case 'confirmed':
      return 'Confirmée'
    case 'pending':
      return booking.instantBook ? 'En attente de paiement' : "En attente de confirmation de l'hôte"
    case 'cancelled':
      return 'Annulée'
    default:
      return booking.status
  }
}

const getPaymentText = (status: string) => {
  switch (status) {
    case 'paid':
      return 'Payée'
    case 'failed':
      return 'Paiement échoué'
    case 'pending':
      return 'Paiement en cours'
    default:
      return 'Non payée'
  }
}

// Une réservation peut être annulée par le voyageur tant qu'elle n'est pas
// déjà annulée ; le serveur applique en plus une condition de délai (24h
// avant l'arrivée) et renvoie une erreur explicite si ce n'est plus possible.
const isCancellable = (booking: Booking) => booking.status !== 'cancelled'

// Une fois l'hôte confirmation reçue (réservation non instantanée), le
// voyageur peut payer depuis son tableau de bord.
const canPayNow = (booking: Booking) =>
  booking.status === 'confirmed' && booking.paymentStatus !== 'paid' && booking.paymentStatus !== 'pending'

const Dashboard = () => {
  const { user } = useAuth()
  const { myBookings, loading: loadingBookings, cancelBooking, payForBooking } = useBookings()
  const { favorites } = useFavorites()
  type DashboardTab = 'overview' | 'my-bookings' | 'trips' | 'alerts' | 'support'
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') as DashboardTab | null
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    initialTab && ['overview', 'my-bookings', 'trips', 'alerts', 'support'].includes(initialTab) ? initialTab : 'overview'
  )
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null)
  const [changingBooking, setChangingBooking] = useState<Booking | null>(null)

  // Un voyageur ajouté à l'équipe d'un établissement accède aussi à l'extranet.
  const [hasTeamAccess, setHasTeamAccess] = useState(false)
  useEffect(() => {
    if (!user || user.accountType === 'host' || user.accountType === 'admin') return
    apiFetch('/host/access', { auth: true })
      .then(() => setHasTeamAccess(true))
      .catch(() => setHasTeamAccess(false))
  }, [user])

  useEffect(() => {
    apiFetch<{ loyalty: Loyalty }>('/loyalty/me', { auth: true })
      .then((d) => setLoyalty(d.loyalty))
      .catch(() => setLoyalty(null))
  }, [])
  const [cancelingId, setCancelingId] = useState<string | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [payingBooking, setPayingBooking] = useState<Booking | null>(null)
  const [payingNow, setPayingNow] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  const handleCancel = async (bookingId: string) => {
    const target = myBookings.find((b) => b.id === bookingId)
    const warning =
      target && target.paymentStatus === 'paid' && target.freeCancellation === false
        ? '\n\nAttention : ce tarif n\'est pas remboursable.'
        : ''
    if (!window.confirm(`Confirmez-vous l'annulation de cette réservation ?${warning}`)) return
    setCancelingId(bookingId)
    setCancelError(null)
    const result = await cancelBooking(bookingId)
    setCancelingId(null)
    if (!result.success) {
      setCancelError(result.error ?? "Impossible d'annuler cette réservation.")
    }
  }

  const handlePayNow = async (input: {
    provider: PaymentProvider
    phone?: string
    card?: { number: string; expiry: string; cvc: string }
  }) => {
    if (!payingBooking) return
    setPaymentError(null)
    setPayingNow(true)
    const result = await payForBooking({ bookingId: payingBooking.id, ...input })
    setPayingNow(false)
    if (result.success) {
      setPayingBooking(null)
    } else {
      setPaymentError(result.error ?? 'Le paiement a échoué, merci de réessayer.')
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-bold text-gray-900 mb-2"
          >
            Bonjour {user?.firstName} 👋
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600"
          >
            Retrouvez vos réservations et vos favoris.
          </motion.p>
        </div>

        {(user?.accountType === 'host' || user?.accountType === 'admin') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {user.accountType === 'host' && (
              <Link
                to="/host"
                className="flex items-center justify-between p-5 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Home className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Espace propriétaire</h3>
                    <p className="text-sm text-gray-600">Gérez vos annonces et vos réservations reçues</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </Link>
            )}
            {user.accountType === 'admin' && (
              <Link
                to="/admin"
                className="flex items-center justify-between p-5 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Administration</h3>
                    <p className="text-sm text-gray-600">Utilisateurs, hébergements et réservations</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </Link>
            )}
          </div>
        )}

        {hasTeamAccess && (
          <Link
            to="/host"
            className="flex items-center justify-between p-5 mb-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
                <Home className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Extranet établissement (équipe)</h3>
                <p className="text-sm text-gray-600">Accédez aux établissements que vous gérez pour leur propriétaire</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-400" />
          </Link>
        )}

        <div className="mb-8">
          <nav className="flex flex-wrap gap-2">
            {[
              { id: 'overview' as const, label: "Vue d'ensemble", icon: Home },
              { id: 'my-bookings' as const, label: 'Mes réservations', icon: Calendar },
              { id: 'trips' as const, label: 'Mes voyages', icon: Plane },
              { id: 'alerts' as const, label: 'Alertes de prix', icon: Bell },
              { id: 'support' as const, label: 'Assistance', icon: Headphones },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors duration-200 ${
                  activeTab === tab.id ? 'bg-primary text-white' : 'text-gray-600 hover:text-primary hover:bg-primary/10'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {activeTab === 'overview' && loyalty && (
          <Link
            to="/club"
            className="flex flex-wrap items-center justify-between gap-4 mb-6 p-6 rounded-2xl shadow-lg bg-gradient-to-r from-primary to-secondary text-white"
          >
            <div className="flex items-center gap-4">
              <Crown className="w-10 h-10" />
              <div>
                <p className="text-sm opacity-90">HomeSweet Club</p>
                <p className="text-2xl font-bold">{loyalty.levelName} · -{loyalty.discountPercent} %</p>
              </div>
            </div>
            <p className="text-sm opacity-90">
              {loyalty.level >= 2
                ? 'Niveau maximum atteint'
                : `${loyalty.completedBookings}/${loyalty.nextLevelAt} réservations vers le niveau 2`}
            </p>
          </Link>
        )}

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Link
              to="/favorites"
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-200"
            >
              <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                <Heart className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-1">{favorites.length}</h3>
              <p className="text-gray-600">Hébergement{favorites.length > 1 ? 's' : ''} favori{favorites.length > 1 ? 's' : ''}</p>
            </Link>
            <button
              onClick={() => setActiveTab('my-bookings')}
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-200 text-left"
            >
              <div className="w-12 h-12 bg-secondary/10 rounded-xl flex items-center justify-center mb-4">
                <Calendar className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-1">{myBookings.length}</h3>
              <p className="text-gray-600">Réservation{myBookings.length > 1 ? 's' : ''}</p>
            </button>
          </div>
        )}

        {activeTab === 'my-bookings' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 mb-6">Mes réservations</h2>
            {cancelError && <p className="text-sm text-accent mb-4">{cancelError}</p>}
            {loadingBookings ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : myBookings.length > 0 ? (
              <div className="space-y-4">
                {myBookings.map((booking) => (
                  <div key={booking.id} className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900">{booking.propertyTitle}</h3>
                        {booking.reference && <p className="text-xs text-gray-400 font-mono">Réf. {booking.reference}</p>}
                        <p className="text-sm text-gray-500">
                          Du {new Date(booking.checkIn).toLocaleDateString('fr-FR')} au{' '}
                          {new Date(booking.checkOut).toLocaleDateString('fr-FR')} · {booking.guests} voyageur{booking.guests > 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{formatPrice(booking.total)}</p>
                        {(booking.discount ?? 0) > 0 && (
                          <p className="text-xs text-green-700" title={booking.discountDetails ?? ''}>
                            dont -{formatPrice(booking.discount ?? 0)} de remises
                          </p>
                        )}
                        <p className="text-xs text-gray-500">
                          {booking.ratePlan === 'non_refundable' ? 'Tarif non remboursable' : booking.freeCancellation ? 'Annulation gratuite' : 'Tarif flexible'}
                        </p>
                        <div className="flex items-center space-x-2 justify-end mt-1">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                            {getStatusText(booking)}
                          </span>
                          <span className="text-xs text-gray-500">{getPaymentText(booking.paymentStatus)}</span>
                        </div>
                        {booking.refundStatus !== 'none' && (
                          <p className="text-xs text-secondary mt-1">
                            {booking.refundStatus === 'refunded' ? 'Remboursement effectué' : 'Remboursement en cours'}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <BookingTracker booking={booking} />
                      {booking.perks && booking.perks.length > 0 && (
                        <p className="text-xs text-secondary mt-2 flex items-center gap-1">
                          <Gift className="w-3.5 h-3.5" /> {booking.perks.join(' · ')}
                        </p>
                      )}
                      {booking.modifiedAt && (
                        <p className="text-xs text-gray-400 mt-1">Dates modifiées le {new Date(booking.modifiedAt).toLocaleDateString('fr-FR')}</p>
                      )}
                    </div>
                    <div className="flex items-center flex-wrap gap-4 mt-3 pt-3 border-t border-gray-200">
                      <button
                        onClick={() => downloadBookingConfirmation(booking)}
                        className="inline-flex items-center space-x-1.5 text-sm text-primary font-medium hover:text-primary/80 transition-colors duration-200"
                      >
                        <Download className="w-4 h-4" />
                        <span>Télécharger la confirmation</span>
                      </button>
                      {canPayNow(booking) && (
                        <button
                          onClick={() => { setPayingBooking(booking); setPaymentError(null) }}
                          className="inline-flex items-center space-x-1.5 text-sm text-green-700 font-medium hover:text-green-800 transition-colors duration-200"
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>Payer maintenant</span>
                        </button>
                      )}
                      {isCancellable(booking) && (
                        <button
                          onClick={() => setChangingBooking(booking)}
                          className="inline-flex items-center space-x-1.5 text-sm text-primary font-medium hover:text-primary/80 transition-colors duration-200"
                        >
                          <CalendarClock className="w-4 h-4" />
                          <span>Modifier les dates</span>
                        </button>
                      )}
                      {isCancellable(booking) && (
                        <button
                          onClick={() => handleCancel(booking.id)}
                          disabled={cancelingId === booking.id}
                          className="inline-flex items-center space-x-1.5 text-sm text-accent font-medium hover:text-accent/80 transition-colors duration-200 disabled:opacity-60"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>{cancelingId === booking.id ? 'Annulation...' : 'Annuler la réservation'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">
                Vous n'avez pas encore de réservation. Parcourez nos{' '}
                <Link to="/properties" className="text-primary hover:underline">hébergements</Link> pour en créer une.
              </p>
            )}
          </motion.div>
        )}
      </div>

      {activeTab === 'trips' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 -mt-0">
          <TravelTrips />
        </div>
      )}
      {activeTab === 'alerts' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <PriceAlerts />
        </div>
      )}
      {activeTab === 'support' && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <SupportChat />
        </div>
      )}

      {changingBooking && <ChangeDatesModal booking={changingBooking} onClose={() => setChangingBooking(null)} />}

      {payingBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md relative">
            <button
              onClick={() => setPayingBooking(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-gray-900 mb-1">Payer la réservation</h2>
            <p className="text-sm text-gray-600 mb-6">{payingBooking.propertyTitle} — {payingBooking.total}€</p>
            <PaymentForm
              amount={payingBooking.total}
              submitting={payingNow}
              error={paymentError}
              onSubmit={handlePayNow}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
