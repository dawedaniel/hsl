import { useEffect, useState, FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, X, AlertCircle, Home, Wallet, Clock, ShieldCheck, CalendarX, MessageSquare, Send, Zap, Wand2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import HostPromotions from '../components/host/HostPromotions'
import HostStats from '../components/host/HostStats'
import HostReviews from '../components/host/HostReviews'
import HostTeam, { PERMISSION_LABELS } from '../components/host/HostTeam'
import HostConnectivity from '../components/host/HostConnectivity'
import BulkEditBar from '../components/host/BulkEditBar'
import SupportChat from '../components/SupportChat'
import { PAYMENT_METHOD_LABELS } from '../lib/format'
import { apiFetch, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'

interface HostProperty {
  id: string
  title: string
  description: string
  type: string
  location: string
  price: number
  rating: number
  reviewCount: number
  guests: number
  bedrooms: number
  beds: number
  bathrooms: number
  featured: boolean
  isPublished: boolean
  instantBook: boolean
  images: string[]
  amenities: string[]
  rules: string[]
  freeCancellation?: boolean
  nonRefundableDiscount?: number
  loyaltyEligible?: boolean
  breakfastPerk?: boolean
  latitude?: number | null
  longitude?: number | null
  languages?: string[]
  paymentMethods?: string[]
  ownerId?: string
  isOwn?: boolean
  permissions?: string[]
}

interface BlockedDate {
  id: string
  startDate: string
  endDate: string
}

interface MessageThread {
  propertyId: string
  propertyTitle: string
  travelerId: string
  travelerName: string
  lastMessage: string
  lastSenderId: string
  lastMessageAt: string
}

interface ThreadMessage {
  id: string
  senderId: string
  body: string
  createdAt: string
}

interface Earnings {
  grossRevenue: number
  commissionRate: number
  commissionAmount: number
  netRevenue: number
  totalPaidOut: number
  totalRequested: number
  availableForPayout: number
}

interface Payout {
  id: string
  amount: number
  status: 'requested' | 'paid' | 'rejected'
  createdAt: string
  processedAt: string | null
}

interface HostBooking {
  id: string
  propertyTitle: string
  travelerName: string
  travelerEmail: string
  checkIn: string
  checkOut: string
  guests: number
  total: number
  status: 'pending' | 'confirmed' | 'cancelled'
  paymentStatus: string
}

interface PropertyFormState {
  title: string
  description: string
  type: string
  location: string
  price: string
  guests: string
  bedrooms: string
  beds: string
  bathrooms: string
  images: string
  amenities: string
  rules: string
  instantBook: boolean
  freeCancellation: boolean
  nonRefundableDiscount: string
  loyaltyEligible: boolean
  breakfastPerk: boolean
  languages: string
  paymentMethods: string[]
  latitude: string
  longitude: string
}

const emptyForm: PropertyFormState = {
  title: '',
  description: '',
  type: 'apartment',
  location: '',
  price: '',
  guests: '2',
  bedrooms: '1',
  beds: '1',
  bathrooms: '1',
  images: '',
  amenities: '',
  rules: '',
  instantBook: true,
  freeCancellation: true,
  nonRefundableDiscount: '0',
  loyaltyEligible: false,
  breakfastPerk: false,
  languages: '',
  paymentMethods: [],
  latitude: '',
  longitude: '',
}

const toFormState = (property: HostProperty): PropertyFormState => ({
  title: property.title,
  description: property.description,
  type: property.type,
  location: property.location,
  price: String(property.price),
  guests: String(property.guests),
  bedrooms: String(property.bedrooms),
  beds: String(property.beds),
  bathrooms: String(property.bathrooms),
  images: property.images.join('\n'),
  amenities: property.amenities.join(', '),
  rules: property.rules.join(', '),
  instantBook: property.instantBook,
  freeCancellation: property.freeCancellation ?? true,
  nonRefundableDiscount: String(property.nonRefundableDiscount ?? 0),
  loyaltyEligible: !!property.loyaltyEligible,
  breakfastPerk: !!property.breakfastPerk,
  languages: (property.languages ?? []).join(', '),
  paymentMethods: property.paymentMethods ?? [],
  latitude: property.latitude != null ? String(property.latitude) : '',
  longitude: property.longitude != null ? String(property.longitude) : '',
})

const getStatusColor = (status: string) => {
  switch (status) {
    case 'confirmed':
      return 'bg-green-100 text-green-700'
    case 'cancelled':
      return 'bg-red-100 text-red-700'
    default:
      return 'bg-yellow-100 text-yellow-700'
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'confirmed':
      return 'Confirmée'
    case 'cancelled':
      return 'Annulée'
    default:
      return 'En attente'
  }
}

const HostDashboard = () => {
  const { user } = useAuth()
  type HostTab = 'properties' | 'bookings' | 'earnings' | 'calendar' | 'messages' | 'promotions' | 'stats' | 'reviews' | 'team' | 'connectivity' | 'support'
  const [activeTab, setActiveTab] = useState<HostTab>('properties')
  // Propriétaire (compte hôte/admin) ou simple membre d'une équipe.
  const isOwner = user?.accountType === 'host' || user?.accountType === 'admin'
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const can = (property: HostProperty, perm: string) => !property.permissions || property.permissions.includes(perm)

  const [properties, setProperties] = useState<HostProperty[]>([])
  const [loadingProperties, setLoadingProperties] = useState(true)
  const [bookings, setBookings] = useState<HostBooking[]>([])
  const [loadingBookings, setLoadingBookings] = useState(true)

  const [earnings, setEarnings] = useState<Earnings | null>(null)
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [loadingEarnings, setLoadingEarnings] = useState(true)
  const [payoutAmount, setPayoutAmount] = useState('')
  const [payoutError, setPayoutError] = useState<string | null>(null)
  const [requestingPayout, setRequestingPayout] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<PropertyFormState>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Calendrier de disponibilités (dates bloquées manuellement).
  const [calendarPropertyId, setCalendarPropertyId] = useState<string | null>(null)
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([])
  const [loadingBlockedDates, setLoadingBlockedDates] = useState(false)
  const [blockStart, setBlockStart] = useState('')
  const [blockEnd, setBlockEnd] = useState('')
  const [blockError, setBlockError] = useState<string | null>(null)

  // Messagerie avec les voyageurs.
  const [threads, setThreads] = useState<MessageThread[]>([])
  const [loadingThreads, setLoadingThreads] = useState(true)
  const [activeThread, setActiveThread] = useState<MessageThread | null>(null)
  const [threadMessages, setThreadMessages] = useState<ThreadMessage[]>([])
  const [loadingThreadMessages, setLoadingThreadMessages] = useState(false)
  const [replyBody, setReplyBody] = useState('')
  const [sendingReply, setSendingReply] = useState(false)

  const loadProperties = () => {
    setLoadingProperties(true)
    apiFetch<{ properties: HostProperty[] }>('/host/properties', { auth: true })
      .then((data) => setProperties(data.properties))
      .catch(() => setProperties([]))
      .finally(() => setLoadingProperties(false))
  }

  const loadBookings = () => {
    setLoadingBookings(true)
    apiFetch<{ bookings: HostBooking[] }>('/host/bookings', { auth: true })
      .then((data) => setBookings(data.bookings))
      .catch(() => setBookings([]))
      .finally(() => setLoadingBookings(false))
  }

  const loadEarnings = () => {
    setLoadingEarnings(true)
    Promise.all([
      apiFetch<Earnings>('/host/earnings', { auth: true }),
      apiFetch<{ payouts: Payout[] }>('/host/payouts', { auth: true }),
    ])
      .then(([earningsData, payoutsData]) => {
        setEarnings(earningsData)
        setPayouts(payoutsData.payouts)
      })
      .catch(() => {
        setEarnings(null)
        setPayouts([])
      })
      .finally(() => setLoadingEarnings(false))
  }

  const loadThreads = () => {
    setLoadingThreads(true)
    apiFetch<{ threads: MessageThread[] }>('/host/messages', { auth: true })
      .then((data) => setThreads(data.threads))
      .catch(() => setThreads([]))
      .finally(() => setLoadingThreads(false))
  }

  useEffect(() => {
    loadProperties()
    loadBookings()
    loadEarnings()
    loadThreads()
  }, [])

  const loadBlockedDates = (propertyId: string) => {
    setLoadingBlockedDates(true)
    apiFetch<{ blockedDates: BlockedDate[] }>(`/host/properties/${propertyId}/blocked-dates`, { auth: true })
      .then((data) => setBlockedDates(data.blockedDates))
      .catch(() => setBlockedDates([]))
      .finally(() => setLoadingBlockedDates(false))
  }

  const openCalendar = (propertyId: string) => {
    setCalendarPropertyId(propertyId)
    setBlockError(null)
    setBlockStart('')
    setBlockEnd('')
    loadBlockedDates(propertyId)
  }

  const handleAddBlockedDate = async (e: FormEvent) => {
    e.preventDefault()
    if (!calendarPropertyId) return
    setBlockError(null)
    if (!blockStart || !blockEnd || new Date(blockEnd) <= new Date(blockStart)) {
      setBlockError('Période invalide.')
      return
    }
    try {
      const data = await apiFetch<{ blockedDate: BlockedDate }>(
        `/host/properties/${calendarPropertyId}/blocked-dates`,
        { method: 'POST', body: { startDate: blockStart, endDate: blockEnd }, auth: true }
      )
      setBlockedDates((prev) => [...prev, data.blockedDate].sort((a, b) => a.startDate.localeCompare(b.startDate)))
      setBlockStart('')
      setBlockEnd('')
    } catch (err) {
      setBlockError(err instanceof ApiError ? err.message : 'Impossible de bloquer cette période.')
    }
  }

  const handleRemoveBlockedDate = async (blockedId: string) => {
    if (!calendarPropertyId) return
    try {
      await apiFetch(`/host/properties/${calendarPropertyId}/blocked-dates/${blockedId}`, {
        method: 'DELETE',
        auth: true,
      })
      setBlockedDates((prev) => prev.filter((b) => b.id !== blockedId))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  const openThread = (thread: MessageThread) => {
    setActiveThread(thread)
    setLoadingThreadMessages(true)
    apiFetch<{ messages: ThreadMessage[] }>(`/host/messages/${thread.propertyId}/${thread.travelerId}`, { auth: true })
      .then((data) => setThreadMessages(data.messages))
      .catch(() => setThreadMessages([]))
      .finally(() => setLoadingThreadMessages(false))
  }

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeThread || !replyBody.trim()) return
    setSendingReply(true)
    try {
      const data = await apiFetch<{ message: ThreadMessage }>(
        `/host/messages/${activeThread.propertyId}/${activeThread.travelerId}`,
        { method: 'POST', body: { body: replyBody }, auth: true }
      )
      setThreadMessages((prev) => [...prev, data.message])
      setReplyBody('')
      loadThreads()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Impossible d'envoyer la réponse.")
    } finally {
      setSendingReply(false)
    }
  }

  const handleRequestPayout = async (e: FormEvent) => {
    e.preventDefault()
    setPayoutError(null)
    const amount = Number(payoutAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setPayoutError('Montant invalide.')
      return
    }
    setRequestingPayout(true)
    try {
      const data = await apiFetch<{ payout: Payout }>('/host/payouts', {
        method: 'POST',
        body: { amount },
        auth: true,
      })
      setPayouts((prev) => [data.payout, ...prev])
      setPayoutAmount('')
      loadEarnings()
    } catch (err) {
      setPayoutError(err instanceof ApiError ? err.message : 'Demande impossible.')
    } finally {
      setRequestingPayout(false)
    }
  }

  const openCreateForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setFormError(null)
    setShowForm(true)
  }

  const openEditForm = (property: HostProperty) => {
    setEditingId(property.id)
    setForm(toFormState(property))
    setFormError(null)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Supprimer définitivement cette annonce ?')) return
    try {
      await apiFetch(`/host/properties/${id}`, { method: 'DELETE', auth: true })
      setProperties((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)

    const body = {
      title: form.title,
      description: form.description,
      type: form.type,
      location: form.location,
      price: Number(form.price),
      guests: Number(form.guests),
      bedrooms: Number(form.bedrooms),
      beds: Number(form.beds),
      bathrooms: Number(form.bathrooms),
      images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      amenities: form.amenities.split(',').map((s) => s.trim()).filter(Boolean),
      rules: form.rules.split(',').map((s) => s.trim()).filter(Boolean),
      instantBook: form.instantBook,
      freeCancellation: form.freeCancellation,
      nonRefundableDiscount: Number(form.nonRefundableDiscount) || 0,
      loyaltyEligible: form.loyaltyEligible,
      breakfastPerk: form.breakfastPerk,
      languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean),
      paymentMethods: form.paymentMethods,
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
    }

    try {
      if (editingId) {
        const data = await apiFetch<{ property: HostProperty }>(`/host/properties/${editingId}`, {
          method: 'PUT',
          body,
          auth: true,
        })
        setProperties((prev) => prev.map((p) => (p.id === editingId ? data.property : p)))
      } else {
        const data = await apiFetch<{ property: HostProperty }>('/host/properties', {
          method: 'POST',
          body,
          auth: true,
        })
        setProperties((prev) => [data.property, ...prev])
      }
      setShowForm(false)
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  const handleBookingStatus = async (id: string, status: 'confirmed' | 'cancelled') => {
    try {
      await apiFetch(`/host/bookings/${id}`, { method: 'PATCH', body: { status }, auth: true })
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  return (
    <div className="min-h-screen bg-surface py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-2"
        >
          Espace propriétaire
        </motion.h1>
        <p className="text-gray-600 mb-8">Gérez vos annonces et vos réservations reçues.</p>

        {user && !user.isVerified && (
          <div className="flex items-start space-x-3 bg-secondary/10 text-secondary rounded-xl p-4 mb-8">
            <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm">
              Votre compte propriétaire est en attente de validation par notre équipe. Vous pouvez dès à présent
              créer vos annonces ; elles seront publiées après vérification.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-1 mb-8 bg-white rounded-xl p-1.5 shadow-sm w-fit">
          <button
            onClick={() => setActiveTab('properties')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === 'properties' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Mes annonces
          </button>
          <button
            onClick={() => setActiveTab('bookings')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === 'bookings' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Réservations reçues
          </button>
          {isOwner && (
          <button
            onClick={() => setActiveTab('earnings')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === 'earnings' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Mes revenus
          </button>
          )}
          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === 'calendar' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Calendrier
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              activeTab === 'messages' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Messages
          </button>
          {([
            { id: 'promotions', label: 'Promotions', show: true },
            { id: 'stats', label: 'Statistiques', show: true },
            { id: 'reviews', label: 'Avis', show: true },
            { id: 'connectivity', label: 'Connectivité', show: true },
            { id: 'team', label: 'Équipe et droits', show: isOwner },
            { id: 'support', label: 'Assistance', show: true },
          ] as { id: HostTab; label: string; show: boolean }[])
            .filter((t) => t.show)
            .map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  activeTab === t.id ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t.label}
              </button>
            ))}
        </div>

        {!isOwner && (
          <div className="bg-primary/5 text-gray-700 rounded-xl p-4 mb-8 text-sm">
            Vous accédez à cet extranet en tant que membre d'équipe : seules les actions correspondant à vos droits sont disponibles.
          </div>
        )}

        {activeTab === 'promotions' && <HostPromotions properties={properties} />}
        {activeTab === 'stats' && <HostStats />}
        {activeTab === 'reviews' && <HostReviews />}
        {activeTab === 'team' && isOwner && <HostTeam />}
        {activeTab === 'connectivity' && <HostConnectivity properties={properties} isOwner={isOwner} />}
        {activeTab === 'support' && <SupportChat title="Contacter l'assistance partenaires" />}

        {activeTab === 'properties' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Mes annonces ({properties.length})</h2>
              {isOwner && (
                <div className="flex items-center gap-2">
                  <Link to="/host/onboarding" className="btn-outline flex items-center space-x-2">
                    <Wand2 className="w-4 h-4" />
                    <span>Inscription guidée</span>
                  </Link>
                  <button onClick={openCreateForm} className="btn-primary flex items-center space-x-2">
                    <Plus className="w-4 h-4" />
                    <span>Nouvelle annonce</span>
                  </button>
                </div>
              )}
            </div>

            {properties.length > 1 && (
              <label className="inline-flex items-center gap-2 text-sm text-gray-600 mb-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedIds.length === properties.length}
                  onChange={(e) => setSelectedIds(e.target.checked ? properties.map((p) => p.id) : [])}
                  className="accent-primary"
                />
                Tout sélectionner (modification en masse)
              </label>
            )}
            <BulkEditBar selectedIds={selectedIds} onDone={loadProperties} onClear={() => setSelectedIds([])} />

            {loadingProperties ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : properties.length === 0 ? (
              <div className="text-center py-12">
                <Home className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">Vous n'avez pas encore d'annonce. Créez-en une pour commencer à recevoir des réservations.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {properties.map((property) => (
                  <div
                    key={property.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-xl"
                  >
                    <div className="flex items-center space-x-4 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(property.id)}
                        onChange={() => toggleSelected(property.id)}
                        aria-label={`Sélectionner ${property.title}`}
                        className="accent-primary flex-shrink-0"
                      />
                      <img
                        src={property.images[0] || 'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg'}
                        alt={property.title}
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-gray-900 truncate">{property.title}</h3>
                          <span
                            className={`flex-shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                              property.isPublished ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}
                          >
                            {property.isPublished ? 'Publiée' : 'En attente de validation'}
                          </span>
                          <span
                            className={`flex-shrink-0 inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                              property.instantBook ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            <span>{property.instantBook ? 'Instantanée' : 'Sur demande'}</span>
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 truncate">
                          {property.location} · {property.price}€/nuit
                          {property.freeCancellation ? ' · Annulation gratuite' : ''}
                          {property.nonRefundableDiscount ? ` · Non remb. -${property.nonRefundableDiscount} %` : ''}
                        </p>
                        {property.isOwn === false && property.permissions && (
                          <p className="text-xs text-primary truncate">
                            Accès équipe : {property.permissions.map((p) => PERMISSION_LABELS[p]?.label ?? p).join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <button
                        onClick={() => { setActiveTab('calendar'); openCalendar(property.id) }}
                        title="Calendrier de disponibilités"
                        className="p-2 text-gray-500 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors duration-200"
                      >
                        <CalendarX className="w-4 h-4" />
                      </button>
                      {can(property, 'property') && (
                        <button
                          onClick={() => openEditForm(property)}
                          className="p-2 text-gray-500 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors duration-200"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {property.isOwn !== false && (
                        <button
                          onClick={() => handleDelete(property.id)}
                          className="p-2 text-gray-500 hover:text-accent hover:bg-accent/5 rounded-lg transition-colors duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Réservations reçues ({bookings.length})</h2>
            {loadingBookings ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : bookings.length === 0 ? (
              <p className="text-gray-600 text-center py-12">Aucune réservation reçue pour le moment.</p>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div key={booking.id} className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">{booking.propertyTitle}</h3>
                        <p className="text-sm text-gray-600">
                          {booking.travelerName} · {booking.travelerEmail}
                        </p>
                        <p className="text-sm text-gray-500">
                          Du {new Date(booking.checkIn).toLocaleDateString('fr-FR')} au{' '}
                          {new Date(booking.checkOut).toLocaleDateString('fr-FR')} · {booking.guests} voyageur
                          {booking.guests > 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{booking.total}€</p>
                        <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(booking.status)}`}>
                          {getStatusText(booking.status)}
                        </span>
                      </div>
                    </div>
                    {booking.status === 'pending' && (
                      <div className="flex space-x-2 mt-3">
                        <button
                          onClick={() => handleBookingStatus(booking.id, 'confirmed')}
                          className="text-sm px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors duration-200"
                        >
                          Confirmer
                        </button>
                        <button
                          onClick={() => handleBookingStatus(booking.id, 'cancelled')}
                          className="text-sm px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                        >
                          Refuser
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'earnings' && (
          <div className="space-y-6">
            {loadingEarnings ? (
              <div className="flex justify-center py-12">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : earnings ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl shadow-lg p-6">
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-3">
                      <Wallet className="w-5 h-5 text-primary" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{earnings.grossRevenue}€</div>
                    <div className="text-gray-600 text-sm">Revenus bruts (réservations payées)</div>
                  </div>
                  <div className="bg-white rounded-2xl shadow-lg p-6">
                    <div className="text-2xl font-bold text-gray-900">{earnings.commissionAmount}€</div>
                    <div className="text-gray-600 text-sm">Commission HomeSweetLoc ({earnings.commissionRate}%)</div>
                  </div>
                  <div className="bg-white rounded-2xl shadow-lg p-6">
                    <div className="text-2xl font-bold text-gray-900">{earnings.netRevenue}€</div>
                    <div className="text-gray-600 text-sm">Revenu net</div>
                  </div>
                  <div className="bg-white rounded-2xl shadow-lg p-6">
                    <div className="text-2xl font-bold text-primary">{earnings.availableForPayout}€</div>
                    <div className="text-gray-600 text-sm">Disponible pour versement</div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Demander un versement</h2>
                  <form onSubmit={handleRequestPayout} className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                    <div className="flex-1 w-full">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Montant (€)</label>
                      <input
                        type="number"
                        min={1}
                        max={earnings.availableForPayout}
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        className="input"
                        placeholder={`Jusqu'à ${earnings.availableForPayout}€`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={requestingPayout || earnings.availableForPayout <= 0}
                      className="btn-primary disabled:opacity-60"
                    >
                      {requestingPayout ? 'Envoi...' : 'Demander le versement'}
                    </button>
                  </form>
                  {payoutError && <p className="text-sm text-accent mt-3">{payoutError}</p>}
                </div>

                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">Historique des versements</h2>
                  {payouts.length === 0 ? (
                    <p className="text-gray-600">Aucune demande de versement pour le moment.</p>
                  ) : (
                    <div className="space-y-3">
                      {payouts.map((payout) => (
                        <div key={payout.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div>
                            <p className="font-semibold text-gray-900">{payout.amount}€</p>
                            <p className="text-xs text-gray-500">
                              Demandé le {new Date(payout.createdAt).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                              payout.status === 'paid'
                                ? 'bg-green-100 text-green-700'
                                : payout.status === 'rejected'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-yellow-100 text-yellow-700'
                            }`}
                          >
                            {payout.status === 'paid' && <ShieldCheck className="w-3.5 h-3.5" />}
                            <span>
                              {payout.status === 'paid'
                                ? 'Versé'
                                : payout.status === 'rejected'
                                  ? 'Rejeté'
                                  : 'En attente'}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-gray-600">Impossible de charger vos revenus pour le moment.</p>
            )}
          </div>
        )}

        {activeTab === 'calendar' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Calendrier de disponibilités</h2>
            <p className="text-gray-600 text-sm mb-6">
              Bloquez des périodes sur l'une de vos annonces (travaux, usage personnel...) en plus des dates déjà réservées.
            </p>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Hébergement</label>
              <select
                value={calendarPropertyId ?? ''}
                onChange={(e) => (e.target.value ? openCalendar(e.target.value) : setCalendarPropertyId(null))}
                className="input w-auto"
              >
                <option value="">Sélectionner une annonce</option>
                {properties.map((property) => (
                  <option key={property.id} value={property.id}>{property.title}</option>
                ))}
              </select>
            </div>

            {calendarPropertyId && (
              <>
                <form onSubmit={handleAddBlockedDate} className="flex flex-col sm:flex-row items-start sm:items-end gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Du</label>
                    <input
                      type="date"
                      value={blockStart}
                      onChange={(e) => setBlockStart(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Au</label>
                    <input
                      type="date"
                      value={blockEnd}
                      onChange={(e) => setBlockEnd(e.target.value)}
                      className="input"
                    />
                  </div>
                  <button type="submit" className="btn-primary flex items-center space-x-2">
                    <CalendarX className="w-4 h-4" />
                    <span>Bloquer cette période</span>
                  </button>
                </form>
                {blockError && <p className="text-sm text-accent mb-4">{blockError}</p>}

                {loadingBlockedDates ? (
                  <div className="flex justify-center py-8">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : blockedDates.length === 0 ? (
                  <p className="text-gray-600">Aucune période bloquée pour cet hébergement.</p>
                ) : (
                  <div className="space-y-2">
                    {blockedDates.map((block) => (
                      <div key={block.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <span className="text-sm text-gray-700">
                          Du {new Date(block.startDate).toLocaleDateString('fr-FR')} au{' '}
                          {new Date(block.endDate).toLocaleDateString('fr-FR')}
                        </span>
                        <button
                          onClick={() => handleRemoveBlockedDate(block.id)}
                          className="p-1.5 text-gray-400 hover:text-accent transition-colors duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-3 min-h-[28rem]">
              <div className="border-r border-gray-100 md:col-span-1">
                <h2 className="text-lg font-bold text-gray-900 p-4 border-b border-gray-100">
                  Messages ({threads.length})
                </h2>
                {loadingThreads ? (
                  <div className="flex justify-center py-8">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : threads.length === 0 ? (
                  <p className="text-gray-600 text-sm p-4">Aucun message pour le moment.</p>
                ) : (
                  <div className="divide-y divide-gray-100 max-h-[28rem] overflow-y-auto">
                    {threads.map((thread) => (
                      <button
                        key={`${thread.propertyId}-${thread.travelerId}`}
                        onClick={() => openThread(thread)}
                        className={`w-full text-left p-4 hover:bg-gray-50 transition-colors duration-200 ${
                          activeThread?.propertyId === thread.propertyId && activeThread?.travelerId === thread.travelerId
                            ? 'bg-primary/5'
                            : ''
                        }`}
                      >
                        <p className="font-semibold text-gray-900 text-sm truncate">{thread.travelerName}</p>
                        <p className="text-xs text-gray-500 truncate">{thread.propertyTitle}</p>
                        <p className="text-xs text-gray-500 truncate mt-1">{thread.lastMessage}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-2 flex flex-col p-4">
                {!activeThread ? (
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                      <p>Sélectionnez une conversation</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="font-bold text-gray-900 mb-1">{activeThread.travelerName}</h3>
                    <p className="text-sm text-gray-500 mb-4">{activeThread.propertyTitle}</p>
                    {loadingThreadMessages ? (
                      <div className="flex-1 flex justify-center items-center">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : (
                      <div className="flex-1 space-y-3 overflow-y-auto mb-4 max-h-80">
                        {threadMessages.map((message) => (
                          <div
                            key={message.id}
                            className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                              message.senderId === activeThread.travelerId
                                ? 'bg-gray-100 text-gray-700'
                                : 'bg-primary text-white ml-auto'
                            }`}
                          >
                            {message.body}
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={handleSendReply} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Votre réponse..."
                        className="input flex-1"
                      />
                      <button
                        type="submit"
                        disabled={sendingReply}
                        className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors duration-200 disabled:opacity-60"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900">
                {editingId ? "Modifier l'annonce" : 'Nouvelle annonce'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="flex items-start space-x-2 bg-accent/10 text-accent rounded-xl p-4">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span className="text-sm">{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Titre</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="input"
                  >
                    <option value="apartment">Appartement</option>
                    <option value="villa">Villa</option>
                    <option value="house">Maison</option>
                    <option value="studio">Studio</option>
                    <option value="bungalow">Bungalow</option>
                    <option value="loft">Loft</option>
                    <option value="chalet">Chalet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Localisation</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="input"
                    placeholder="Douala, Cameroun"
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prix/nuit</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Voyageurs</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.guests}
                    onChange={(e) => setForm({ ...form, guests: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Chambres</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lits</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.beds}
                    onChange={(e) => setForm({ ...form, beds: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SDB</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Images (une URL par ligne)
                </label>
                <textarea
                  rows={3}
                  value={form.images}
                  onChange={(e) => setForm({ ...form, images: e.target.value })}
                  className="input"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Équipements (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={form.amenities}
                  onChange={(e) => setForm({ ...form, amenities: e.target.value })}
                  className="input"
                  placeholder="Wi-Fi gratuit, Parking privé, Climatisation"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Règlement intérieur (séparé par des virgules)
                </label>
                <input
                  type="text"
                  value={form.rules}
                  onChange={(e) => setForm({ ...form, rules: e.target.value })}
                  className="input"
                  placeholder="Non-fumeur, Arrivée après 15h"
                />
              </div>

              <label className="flex items-start space-x-3 p-4 bg-gray-50 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.instantBook}
                  onChange={(e) => setForm({ ...form, instantBook: e.target.checked })}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary mt-1"
                />
                <div>
                  <div className="font-medium text-gray-900">Réservation instantanée</div>
                  <div className="text-sm text-gray-600">
                    Si désactivée, chaque demande devra d'abord être confirmée par vous avant que le voyageur puisse payer.
                  </div>
                </div>
              </label>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="font-semibold text-gray-900 mb-3">Conditions et plans tarifaires</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer">
                    <input type="checkbox" checked={form.freeCancellation} onChange={(e) => setForm({ ...form, freeCancellation: e.target.checked })} className="mt-1 accent-primary" />
                    <span className="text-sm"><span className="font-medium text-gray-900 block">Annulation gratuite</span>Jusqu'à 24 h avant l'arrivée (tarif flexible)</span>
                  </label>
                  <label className="p-3 bg-gray-50 rounded-xl text-sm">
                    <span className="font-medium text-gray-900 block mb-1">Tarif non remboursable (remise %)</span>
                    <input type="number" min={0} max={50} value={form.nonRefundableDiscount} onChange={(e) => setForm({ ...form, nonRefundableDiscount: e.target.value })} className="input" />
                    <span className="text-xs text-gray-500">0 = plan non proposé</span>
                  </label>
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer">
                    <input type="checkbox" checked={form.loyaltyEligible} onChange={(e) => setForm({ ...form, loyaltyEligible: e.target.checked })} className="mt-1 accent-primary" />
                    <span className="text-sm"><span className="font-medium text-gray-900 block">Participer au HomeSweet Club</span>10 % de remise (15 % au niveau 2) pour les membres</span>
                  </label>
                  <label className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer">
                    <input type="checkbox" checked={form.breakfastPerk} onChange={(e) => setForm({ ...form, breakfastPerk: e.target.checked })} className="mt-1 accent-primary" />
                    <span className="text-sm"><span className="font-medium text-gray-900 block">Petit-déjeuner offert</span>Aux membres HomeSweet Club niveau 2</span>
                  </label>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-3">
                <h3 className="font-semibold text-gray-900">Paiement, langues et position</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                    <label key={value} className={`text-sm px-3 py-1.5 rounded-full border cursor-pointer ${form.paymentMethods.includes(value) ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200'}`}>
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={form.paymentMethods.includes(value)}
                        onChange={() =>
                          setForm({
                            ...form,
                            paymentMethods: form.paymentMethods.includes(value)
                              ? form.paymentMethods.filter((m) => m !== value)
                              : [...form.paymentMethods, value],
                          })
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Langues parlées (ex. Français, Anglais)" className="input" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" step="any" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="Latitude (optionnel)" className="input" />
                  <input type="number" step="any" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="Longitude (optionnel)" className="input" />
                </div>
                <p className="text-xs text-gray-500">Sans coordonnées, l'établissement est placé approximativement sur la carte d'après sa ville.</p>
              </div>

              <div className="flex space-x-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1 disabled:opacity-60">
                  {saving ? 'Enregistrement...' : editingId ? 'Enregistrer les modifications' : "Créer l'annonce"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn-outline flex-1"
                >
                  Annuler
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}

export default HostDashboard
