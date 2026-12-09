import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Heart,
  Share2,
  MapPin,
  Star,
  Users,
  Shield,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Check,
  MessageCircle,
  Download,
  Sparkles,
  Zap,
  Clock,
  Tag,
  Languages,
  CreditCard,
  Gift,
  Scale
} from 'lucide-react'
import { formatPrice, PAYMENT_METHOD_LABELS } from '../lib/format'
import { useCompare } from '../context/CompareContext'
import { apiFetch, ApiError } from '../lib/api'
import { PropertyDetail as PropertyDetailType, StayQuote } from '../types'
import { useFavorites } from '../context/FavoritesContext'
import { useAuth } from '../context/AuthContext'
import { useBookings, Booking, PaymentProvider } from '../context/BookingsContext'
import PaymentForm from '../components/PaymentForm'
import PropertyReviews from '../components/PropertyReviews'
import PropertyMessaging from '../components/PropertyMessaging'
import { propertyWhatsappLink } from '../lib/whatsapp'
import { downloadBookingConfirmation } from '../lib/confirmation'

const nightsBetween = (checkIn: string, checkOut: string): number => {
  if (!checkIn || !checkOut) return 0
  const start = new Date(checkIn).getTime()
  const end = new Date(checkOut).getTime()
  const nights = Math.round((end - start) / (1000 * 60 * 60 * 24))
  return nights > 0 ? nights : 0
}

const PropertyDetail = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { isFavorite, toggleFavorite } = useFavorites()
  const { user } = useAuth()
  const { addBooking, payForBooking } = useBookings()

  const [property, setProperty] = useState<PropertyDetailType | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(2)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Étapes du processus : formulaire de séjour -> paiement (réservation
  // instantanée) ou attente de confirmation de l'hôte -> confirmation.
  const [bookingStep, setBookingStep] = useState<'form' | 'payment' | 'pending-approval' | 'success'>('form')
  const [pendingBooking, setPendingBooking] = useState<Booking | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [payingNow, setPayingNow] = useState(false)

  // Plan tarifaire choisi et devis calculé par le serveur (promotions,
  // tarif non remboursable, remise HomeSweet Club si connecté).
  const [ratePlan, setRatePlan] = useState<'flexible' | 'non_refundable'>('flexible')
  const [quote, setQuote] = useState<StayQuote | null>(null)
  const { isCompared, toggleCompare, isFull } = useCompare()

  useEffect(() => {
    setQuote(null)
    if (!id || !checkIn || !checkOut || nightsBetween(checkIn, checkOut) <= 0) return
    let cancelled = false
    apiFetch<{ quote: StayQuote }>(`/properties/${id}/quote`, {
      method: 'POST',
      body: { checkIn, checkOut, ratePlan },
      auth: true,
    })
      .then((data) => {
        if (!cancelled) setQuote(data.quote)
      })
      .catch(() => {
        if (!cancelled) setQuote(null)
      })
    return () => {
      cancelled = true
    }
  }, [id, checkIn, checkOut, ratePlan, user])

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setLoadError(null)
    apiFetch<{ property: PropertyDetailType }>(`/properties/${id}`)
      .then((data) => setProperty(data.property))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setProperty(null)
        } else {
          setLoadError(
            err instanceof ApiError ? err.message : 'Impossible de charger cet hébergement.'
          )
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Une erreur est survenue</h1>
          <p className="text-gray-600 mb-6">{loadError}</p>
          <Link to="/properties" className="btn-primary">
            Retour aux hébergements
          </Link>
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Hébergement non trouvé</h1>
          <Link to="/properties" className="btn-primary">
            Retour aux hébergements
          </Link>
        </div>
      </div>
    )
  }

  const nights = nightsBetween(checkIn, checkOut)
  const baseSubtotal = quote?.baseSubtotal ?? nights * property.price
  const serviceFee = quote?.serviceFee ?? Math.round(baseSubtotal * 0.1)
  const total = quote?.total ?? baseSubtotal + serviceFee

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev === property.images.length - 1 ? 0 : prev + 1))
  }

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? property.images.length - 1 : prev - 1))
  }

  const handleShare = async () => {
    const shareUrl = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: property.title, url: shareUrl })
      } catch {
        // L'utilisateur a annulé le partage, rien à faire.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      alert('Lien copié dans le presse-papiers !')
    } catch {
      alert(shareUrl)
    }
  }

  const isGuestFavorite = property.rating >= 4.8 && property.reviews >= 10

  const handleBooking = async () => {
    setBookingError(null)

    if (!user) {
      navigate('/login', { state: { from: `/property/${property.id}` } })
      return
    }

    if (!checkIn || !checkOut) {
      setBookingError('Merci de choisir une date d\'arrivée et de départ.')
      return
    }

    if (nights <= 0) {
      setBookingError('La date de départ doit être après la date d\'arrivée.')
      return
    }

    setSubmitting(true)
    const result = await addBooking({
      propertyId: property.id,
      checkIn,
      checkOut,
      guests,
      ratePlan,
    })
    setSubmitting(false)

    if (result.success && result.booking) {
      setPendingBooking(result.booking)
      // Si l'hôte n'a pas activé la réservation instantanée, la demande
      // doit d'abord être confirmée avant tout paiement.
      setBookingStep(result.booking.instantBook ? 'payment' : 'pending-approval')
    } else {
      setBookingError(result.error ?? 'Une erreur est survenue, merci de réessayer.')
    }
  }

  const handlePayment = async (input: {
    provider: PaymentProvider
    phone?: string
    card?: { number: string; expiry: string; cvc: string }
  }) => {
    if (!pendingBooking) return
    setPaymentError(null)
    setPayingNow(true)
    const result = await payForBooking({ bookingId: pendingBooking.id, ...input })
    setPayingNow(false)

    if (result.success) {
      setPendingBooking((prev) =>
        prev ? { ...prev, status: 'confirmed', paymentStatus: 'paid' } : prev
      )
      setBookingStep('success')
    } else {
      setPaymentError(result.error ?? 'Le paiement a échoué, merci de réessayer.')
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to="/properties"
          className="inline-flex items-center text-primary hover:text-primary/80 transition-colors duration-200 mb-6"
        >
          <ChevronLeft className="w-5 h-5 mr-1" />
          Retour aux hébergements
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative h-96 md:h-[500px] rounded-2xl overflow-hidden mb-8"
        >
          <img
            src={property.images[currentImageIndex]}
            alt={property.title}
            className="w-full h-full object-cover"
          />

          <button
            onClick={prevImage}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg hover:bg-white transition-all duration-200"
          >
            <ChevronLeft className="w-6 h-6 text-gray-800" />
          </button>
          <button
            onClick={nextImage}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg hover:bg-white transition-all duration-200"
          >
            <ChevronRight className="w-6 h-6 text-gray-800" />
          </button>

          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
            {property.images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentImageIndex(index)}
                className={`w-3 h-3 rounded-full transition-all duration-200 ${
                  index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>

          <div className="absolute top-4 right-4 flex space-x-2">
            <button
              onClick={() => toggleFavorite(property)}
              className="bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg hover:bg-white transition-all duration-200"
            >
              <Heart
                className={`w-6 h-6 ${
                  isFavorite(property.id) ? 'text-accent fill-accent' : 'text-gray-600'
                }`}
              />
            </button>
            <button
              onClick={handleShare}
              className="bg-white/90 backdrop-blur-sm p-3 rounded-full shadow-lg hover:bg-white transition-all duration-200"
            >
              <Share2 className="w-6 h-6 text-gray-600" />
            </button>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                    {property.title}
                  </h1>
                  <div className="flex items-center text-gray-600 mb-4">
                    <MapPin className="w-5 h-5 mr-2" />
                    <span className="text-lg">{property.location}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {isGuestFavorite && (
                    <div className="flex items-center space-x-1.5 bg-white border border-gray-200 px-4 py-2 rounded-full text-sm font-semibold text-gray-900 shadow-sm">
                      <Sparkles className="w-4 h-4 text-secondary" />
                      <span>Coup de cœur voyageurs</span>
                    </div>
                  )}
                  {property.featured && (
                    <div className="bg-secondary text-white px-4 py-2 rounded-full text-sm font-semibold">
                      Mis en avant
                    </div>
                  )}
                  <div
                    className={`flex items-center space-x-1.5 px-4 py-2 rounded-full text-sm font-semibold ${
                      property.instantBook ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {property.instantBook ? <Zap className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                    <span>{property.instantBook ? 'Réservation instantanée' : 'Demande de réservation'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-6 text-gray-600">
                <div className="flex items-center">
                  <Users className="w-5 h-5 mr-2" />
                  <span>{property.guests} voyageurs</span>
                </div>
                <div><span>{property.rooms} chambres</span></div>
                <div><span>{property.bathrooms} salles de bain</span></div>
                <div className="flex items-center">
                  <Star className="w-5 h-5 text-secondary fill-secondary mr-1" />
                  <span className="font-semibold text-gray-900">{property.rating}</span>
                  <span className="ml-1">({property.reviews} avis)</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Description</h2>
              <p className="text-gray-600 leading-relaxed text-lg">{property.description}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mb-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Équipements</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {property.amenitiesDetailed.map((amenity, index) => (
                  <div key={index} className="flex items-center space-x-3 p-4 bg-white rounded-xl">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Check className="w-5 h-5 text-primary" />
                    </div>
                    <span className="text-gray-700 font-medium">{amenity.name}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Votre hôte</h2>
              <div className="bg-white rounded-2xl p-6">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <img
                      src={property.host.avatar}
                      alt={property.host.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    {property.host.verified && (
                      <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1">
                        <Shield className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{property.host.name}</h3>
                    <div className="flex items-center space-x-4 text-gray-600">
                      <div className="flex items-center">
                        <Star className="w-4 h-4 text-secondary fill-secondary mr-1" />
                        <span>{property.host.rating} ({property.host.reviews} avis)</span>
                      </div>
                      <span>Hôte depuis {property.host.joinDate}</span>
                    </div>
                  </div>
                </div>
                {property.host.bio && (
                  <p className="mt-4 text-gray-600 leading-relaxed">{property.host.bio}</p>
                )}
                {property.languages && property.languages.length > 0 && (
                  <p className="mt-3 text-sm text-gray-600 flex items-center gap-2">
                    <Languages className="w-4 h-4 text-primary" />
                    Langues parlées : {property.languages.join(', ')}
                  </p>
                )}
                <div className="mt-5 pt-5 border-t border-gray-100">
                  <PropertyMessaging propertyId={property.id} />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Règles de la maison</h2>
              <div className="bg-white rounded-2xl p-6">
                <ul className="space-y-3">
                  {property.rules.map((rule, index) => (
                    <li key={index} className="flex items-center space-x-3">
                      <Check className="w-5 h-5 text-primary flex-shrink-0" />
                      <span className="text-gray-700">{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52 }}
              className="mt-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Conditions et paiement</h2>
              <div className="bg-white rounded-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-gray-700">
                    {property.freeCancellation
                      ? "Annulation gratuite jusqu'à 24 h avant l'arrivée (tarif flexible), avec remboursement intégral."
                      : "Cet hébergement ne propose pas l'annulation gratuite : une annulation n'ouvre pas droit à remboursement."}
                  </p>
                </div>
                {(property.nonRefundableDiscount ?? 0) > 0 && (
                  <div className="flex items-start gap-3">
                    <Tag className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                    <p className="text-gray-700">
                      Tarif non remboursable disponible : -{property.nonRefundableDiscount} % sur le prix du séjour, sans remboursement en cas d'annulation.
                    </p>
                  </div>
                )}
                {property.promotion && (
                  <div className="flex items-start gap-3">
                    <Gift className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <p className="text-gray-700">
                      Promotion « {property.promotion.name} » : -{property.promotion.discountPercent} % pour une arrivée entre le{' '}
                      {new Date(property.promotion.startDate).toLocaleDateString('fr-FR')} et le{' '}
                      {new Date(property.promotion.endDate).toLocaleDateString('fr-FR')}
                      {property.promotion.minNights > 1 ? `, à partir de ${property.promotion.minNights} nuits` : ''}.
                    </p>
                  </div>
                )}
                {property.loyaltyEligible && (
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                    <p className="text-gray-700">
                      Participe au <Link to="/club" className="text-primary font-medium hover:underline">HomeSweet Club</Link> : 10 à 15 % de remise pour les membres
                      {property.breakfastPerk ? ', petit-déjeuner offert au niveau 2' : ''}.
                    </p>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <CreditCard className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-gray-700">
                    Paiement sécurisé en ligne (MTN Mobile Money, Orange Money, carte bancaire)
                    {property.paymentMethods && property.paymentMethods.length > 0
                      ? `. Moyens acceptés par l'établissement : ${property.paymentMethods.map((m) => PAYMENT_METHOD_LABELS[m] ?? m).join(', ')}.`
                      : '.'}
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="mt-8"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Localisation</h2>
              <div className="rounded-2xl overflow-hidden shadow-sm">
                <iframe
                  title="Localisation de l'hébergement"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(
                    property.address || property.location
                  )}&output=embed`}
                  width="100%"
                  height="350"
                  style={{ border: 0 }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-8"
            >
              <PropertyReviews propertyId={property.id} />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:sticky lg:top-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6">
              {bookingStep === 'success' ? (
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Réservation confirmée !</h3>
                  <p className="text-gray-600 mb-6">
                    Votre paiement a été accepté et votre réservation est confirmée. Retrouvez-la dans votre tableau de bord.
                  </p>
                  {pendingBooking && (
                    <button
                      onClick={() => downloadBookingConfirmation(pendingBooking)}
                      className="w-full flex items-center justify-center space-x-2 text-primary font-semibold border-2 border-primary rounded-xl py-3 mb-3 hover:bg-primary/5 transition-colors duration-200"
                    >
                      <Download className="w-4 h-4" />
                      <span>Télécharger la confirmation</span>
                    </button>
                  )}
                  <Link to="/dashboard" className="btn-primary w-full inline-block text-center">
                    Voir mes réservations
                  </Link>
                </div>
              ) : bookingStep === 'pending-approval' && pendingBooking ? (
                <div className="text-center py-4">
                  <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Clock className="w-8 h-8 text-secondary" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Demande envoyée à l'hôte</h3>
                  <p className="text-gray-600 mb-6">
                    Cet hébergement n'est pas en réservation instantanée. Votre demande a été transmise à l'hôte ;
                    vous pourrez payer dès qu'elle sera confirmée, depuis votre tableau de bord.
                  </p>
                  <Link to="/dashboard" className="btn-primary w-full inline-block text-center">
                    Voir mes réservations
                  </Link>
                </div>
              ) : bookingStep === 'payment' && pendingBooking ? (
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Paiement de la réservation</h3>
                  <p className="text-gray-600 text-sm mb-6">
                    {pendingBooking.propertyTitle} · {new Date(pendingBooking.checkIn).toLocaleDateString('fr-FR')}
                    {' '}au {new Date(pendingBooking.checkOut).toLocaleDateString('fr-FR')}
                  </p>
                  <PaymentForm
                    amount={pendingBooking.total}
                    submitting={payingNow}
                    error={paymentError}
                    onSubmit={handlePayment}
                  />
                  <button
                    onClick={() => {
                      setBookingStep('form')
                      setPendingBooking(null)
                    }}
                    className="w-full text-center text-sm text-gray-500 hover:text-gray-700 mt-4"
                  >
                    Annuler et modifier les dates
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline justify-between mb-6">
                    <div>
                      <span className="text-3xl font-bold text-primary">{property.price}€</span>
                      <span className="text-gray-600 ml-2">/ nuit</span>
                    </div>
                    <div className="flex items-center">
                      <Star className="w-5 h-5 text-secondary fill-secondary mr-1" />
                      <span className="font-semibold">{property.rating}</span>
                      <span className="text-gray-600 ml-1">({property.reviews})</span>
                    </div>
                  </div>

                  {(property.freeCancellation || property.promotion) && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {property.freeCancellation && (
                        <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded">Annulation gratuite</span>
                      )}
                      {property.promotion && (
                        <span className="text-xs font-medium text-white bg-accent px-2 py-1 rounded">
                          -{property.promotion.discountPercent} % · {property.promotion.name}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-4 mb-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Arrivée</label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                          <input
                            type="date"
                            value={checkIn}
                            onChange={(e) => setCheckIn(e.target.value)}
                            className="input pl-10"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Départ</label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                          <input
                            type="date"
                            value={checkOut}
                            onChange={(e) => setCheckOut(e.target.value)}
                            className="input pl-10"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Voyageurs</label>
                      <div className="relative">
                        <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <select
                          value={guests}
                          onChange={(e) => setGuests(parseInt(e.target.value, 10))}
                          className="input pl-10"
                        >
                          {[...Array(property.guests)].map((_, i) => (
                            <option key={i + 1} value={i + 1}>
                              {i + 1} {i + 1 === 1 ? 'voyageur' : 'voyageurs'}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {(property.nonRefundableDiscount ?? 0) > 0 && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Plan tarifaire</label>
                      <div className="space-y-2">
                        {([
                          {
                            value: 'flexible' as const,
                            title: 'Flexible',
                            text: property.freeCancellation ? "Annulation gratuite jusqu'à 24 h avant" : 'Prix standard',
                          },
                          {
                            value: 'non_refundable' as const,
                            title: `Non remboursable (-${property.nonRefundableDiscount} %)`,
                            text: 'Moins cher, aucun remboursement en cas d’annulation',
                          },
                        ]).map((plan) => (
                          <label
                            key={plan.value}
                            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${
                              ratePlan === plan.value ? 'border-primary bg-primary/5' : 'border-gray-200'
                            }`}
                          >
                            <input
                              type="radio"
                              name="ratePlan"
                              checked={ratePlan === plan.value}
                              onChange={() => setRatePlan(plan.value)}
                              className="mt-1 accent-primary"
                            />
                            <span>
                              <span className="block font-medium text-gray-900">{plan.title}</span>
                              <span className="block text-xs text-gray-500">{plan.text}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {nights > 0 && (
                    <div className="border-t border-gray-200 pt-4 mb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">
                          {formatPrice(property.price)} × {nights} nuit{nights > 1 ? 's' : ''}
                        </span>
                        <span className="font-semibold">{formatPrice(baseSubtotal)}</span>
                      </div>
                      {quote?.discountLines.map((line) => (
                        <div key={line.label} className="flex justify-between items-center mb-2 text-green-700">
                          <span>{line.label} (-{line.percent} %)</span>
                          <span className="font-semibold">-{formatPrice(line.amount)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">Frais de service</span>
                        <span className="font-semibold">{formatPrice(serviceFee)}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                        <span className="text-lg font-bold">Total</span>
                        <span className="text-lg font-bold text-primary">{formatPrice(total)}</span>
                      </div>
                      {quote && quote.perks.length > 0 && (
                        <p className="mt-3 text-sm text-secondary flex items-center gap-2">
                          <Gift className="w-4 h-4" /> Inclus : {quote.perks.join(' · ')}
                        </p>
                      )}
                      {quote && (
                        <p className={`mt-2 text-xs ${quote.freeCancellation ? 'text-green-700' : 'text-gray-500'}`}>
                          {quote.freeCancellation
                            ? "Annulation gratuite jusqu'à 24 h avant l'arrivée."
                            : 'Non remboursable en cas d’annulation.'}
                        </p>
                      )}
                    </div>
                  )}

                  {bookingError && <p className="text-sm text-accent mb-4">{bookingError}</p>}

                  <button
                    onClick={handleBooking}
                    disabled={submitting}
                    className="w-full btn-secondary text-lg py-4 disabled:opacity-60"
                  >
                    {submitting
                      ? 'Envoi en cours...'
                      : !user
                        ? 'Se connecter pour réserver'
                        : property.instantBook
                          ? 'Réserver maintenant'
                          : 'Envoyer la demande de réservation'}
                  </button>

                  <p className="text-center text-sm text-gray-500 mt-4">
                    Vous ne serez pas débité pour le moment
                  </p>

                  <button
                    onClick={() => toggleCompare(property)}
                    disabled={!isCompared(property.id) && isFull}
                    className="mt-4 w-full flex items-center justify-center space-x-2 border-2 border-gray-200 rounded-xl py-3 font-semibold text-gray-700 hover:border-primary transition-all duration-200 disabled:opacity-50"
                  >
                    <Scale className="w-5 h-5" />
                    <span>{isCompared(property.id) ? 'Retirer de la comparaison' : 'Ajouter à la comparaison'}</span>
                  </button>

                  <a
                    href={propertyWhatsappLink(property.title, property.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 w-full flex items-center justify-center space-x-2 bg-[#25D366] text-white rounded-xl py-3 font-semibold hover:brightness-95 transition-all duration-200"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Réserver via WhatsApp</span>
                  </a>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default PropertyDetail
