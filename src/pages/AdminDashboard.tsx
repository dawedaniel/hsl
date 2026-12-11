import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Home, Calendar, TrendingUp, Trash2, Star, ShieldCheck, Clock, MessageSquare, Wallet, Settings as SettingsIcon, Briefcase, XCircle } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { AccountType, PartnerType } from '../context/AuthContext'
import AdminSupportInbox from '../components/admin/AdminSupportInbox'
import TravelOffersManager from '../components/TravelOffersManager'
import AdminNewsletter from '../components/admin/AdminNewsletter'

interface Stats {
  userCount: number
  propertyCount: number
  bookingCount: number
  totalRevenue: number
  pendingProperties: number
  pendingHosts: number
  pendingPayouts: number
  pendingPartners: number
}

interface AdminUser {
  id: string
  email: string
  firstName: string
  lastName: string
  accountType: AccountType
  isVerified: boolean
  createdAt: string
}

interface AdminProperty {
  id: string
  title: string
  type: string
  location: string
  price: number
  featured: boolean
  isPublished: boolean
  hostName: string
  hostEmail: string | null
  hostVerified: boolean
}

interface AdminBooking {
  id: string
  propertyTitle: string
  travelerName: string
  checkIn: string
  checkOut: string
  total: number
  status: string
  paymentStatus: string
  refundStatus: 'none' | 'requested' | 'refunded'
}

interface AdminReview {
  id: string
  propertyTitle: string
  author: string
  rating: number
  comment: string
  createdAt: string
}

interface AdminPayout {
  id: string
  hostName: string
  hostEmail: string
  amount: number
  status: 'requested' | 'paid' | 'rejected'
  createdAt: string
}

interface AdminPartner {
  id: string
  companyName: string
  partnerType: PartnerType
  description: string | null
  phone: string | null
  website: string | null
  status: 'pending' | 'approved' | 'rejected'
  contactName: string
  email: string
  createdAt: string
}

const partnerTypeLabels: Record<PartnerType, string> = {
  agence_immobiliere: 'Agence immobilière',
  hotel_residence: 'Hôtel / résidence',
  transport: 'Transport',
  agence_voyage: 'Agence de voyage',
  assurance: 'Assurance',
  autre: 'Autre',
}

type Tab = 'overview' | 'users' | 'properties' | 'bookings' | 'reviews' | 'payouts' | 'partners' | 'settings' | 'support' | 'travel' | 'newsletter'

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  const [stats, setStats] = useState<Stats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [properties, setProperties] = useState<AdminProperty[]>([])
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [payouts, setPayouts] = useState<AdminPayout[]>([])
  const [partners, setPartners] = useState<AdminPartner[]>([])
  const [commissionRate, setCommissionRate] = useState<number>(10)
  const [commissionInput, setCommissionInput] = useState('10')
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      apiFetch<Stats>('/admin/stats', { auth: true }),
      apiFetch<{ users: AdminUser[] }>('/admin/users', { auth: true }),
      apiFetch<{ properties: AdminProperty[] }>('/admin/properties', { auth: true }),
      apiFetch<{ bookings: AdminBooking[] }>('/admin/bookings', { auth: true }),
      apiFetch<{ reviews: AdminReview[] }>('/admin/reviews', { auth: true }),
      apiFetch<{ payouts: AdminPayout[] }>('/admin/payouts', { auth: true }),
      apiFetch<{ commissionRate: number }>('/admin/settings', { auth: true }),
      apiFetch<{ partners: AdminPartner[] }>('/admin/partners', { auth: true }),
    ])
      .then(([statsData, usersData, propertiesData, bookingsData, reviewsData, payoutsData, settingsData, partnersData]) => {
        setStats(statsData)
        setUsers(usersData.users)
        setProperties(propertiesData.properties)
        setBookings(bookingsData.bookings)
        setReviews(reviewsData.reviews)
        setPayouts(payoutsData.payouts)
        setCommissionRate(settingsData.commissionRate)
        setCommissionInput(String(settingsData.commissionRate))
        setPartners(partnersData.partners)
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Impossible de charger les données d'administration.")
      })
      .finally(() => setLoading(false))
  }, [])

  const changeRole = async (userId: string, accountType: AccountType) => {
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: { accountType },
        auth: true,
      })
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, accountType } : u)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const deleteUser = async (userId: string) => {
    if (!window.confirm('Supprimer définitivement ce compte ?')) return
    try {
      await apiFetch(`/admin/users/${userId}`, { method: 'DELETE', auth: true })
      setUsers((prev) => prev.filter((u) => u.id !== userId))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  const toggleFeatured = async (propertyId: string, featured: boolean) => {
    try {
      await apiFetch(`/admin/properties/${propertyId}/featured`, {
        method: 'PATCH',
        body: { featured },
        auth: true,
      })
      setProperties((prev) => prev.map((p) => (p.id === propertyId ? { ...p, featured } : p)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const deleteProperty = async (propertyId: string) => {
    if (!window.confirm('Supprimer définitivement cet hébergement ?')) return
    try {
      await apiFetch(`/admin/properties/${propertyId}`, { method: 'DELETE', auth: true })
      setProperties((prev) => prev.filter((p) => p.id !== propertyId))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  const togglePublished = async (propertyId: string, isPublished: boolean) => {
    try {
      await apiFetch(`/admin/properties/${propertyId}/publish`, {
        method: 'PATCH',
        body: { isPublished },
        auth: true,
      })
      setProperties((prev) => prev.map((p) => (p.id === propertyId ? { ...p, isPublished } : p)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const toggleHostVerified = async (userId: string, isVerified: boolean) => {
    try {
      await apiFetch(`/admin/users/${userId}/verify`, {
        method: 'PATCH',
        body: { isVerified },
        auth: true,
      })
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isVerified } : u)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const markRefunded = async (bookingId: string) => {
    if (!window.confirm('Confirmer que le remboursement a bien été effectué ?')) return
    try {
      await apiFetch(`/admin/bookings/${bookingId}/refund`, { method: 'PATCH', auth: true })
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, refundStatus: 'refunded' } : b)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const deleteReview = async (reviewId: string) => {
    if (!window.confirm('Supprimer définitivement cet avis ?')) return
    try {
      await apiFetch(`/admin/reviews/${reviewId}`, { method: 'DELETE', auth: true })
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  const updatePayoutStatus = async (payoutId: string, status: 'paid' | 'rejected') => {
    try {
      await apiFetch(`/admin/payouts/${payoutId}`, { method: 'PATCH', body: { status }, auth: true })
      setPayouts((prev) => prev.map((p) => (p.id === payoutId ? { ...p, status } : p)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const updatePartnerStatus = async (partnerId: string, status: 'approved' | 'rejected') => {
    try {
      await apiFetch(`/admin/partners/${partnerId}/status`, { method: 'PATCH', body: { status }, auth: true })
      setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, status } : p)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const saveCommissionRate = async () => {
    setSettingsMessage(null)
    const rate = Number(commissionInput)
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setSettingsMessage('Le taux doit être compris entre 0 et 100.')
      return
    }
    setSavingSettings(true)
    try {
      await apiFetch<{ commissionRate: number }>('/admin/settings', {
        method: 'PATCH',
        body: { commissionRate: rate },
        auth: true,
      })
      setCommissionRate(rate)
      setSettingsMessage('Taux de commission mis à jour.')
    } catch (err) {
      setSettingsMessage(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    } finally {
      setSavingSettings(false)
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: "Vue d'ensemble" },
    { id: 'users', label: 'Utilisateurs' },
    { id: 'properties', label: 'Hébergements' },
    { id: 'bookings', label: 'Réservations' },
    { id: 'reviews', label: 'Avis' },
    { id: 'payouts', label: 'Versements' },
    { id: 'partners', label: 'Partenaires' },
    { id: 'travel', label: 'Offres voyage' },
    { id: 'support', label: 'Assistance' },
    { id: 'newsletter', label: 'Newsletter' },
    { id: 'settings', label: 'Paramètres' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <p className="text-accent">{error}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-2"
        >
          Administration
        </motion.h1>
        <p className="text-gray-600 mb-8">Supervisez les utilisateurs, les hébergements et les réservations.</p>

        <div className="flex flex-wrap gap-2 mb-8 bg-white rounded-xl p-1.5 shadow-sm w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                activeTab === tab.id ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: Users, label: 'Utilisateurs', value: stats.userCount },
                { icon: Home, label: 'Hébergements', value: stats.propertyCount },
                { icon: Calendar, label: 'Réservations', value: stats.bookingCount },
                { icon: TrendingUp, label: 'Revenus payés', value: `${stats.totalRevenue}€` },
              ].map((item) => (
                <div key={item.label} className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                    <item.icon className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{item.value}</div>
                  <div className="text-gray-600 text-sm">{item.label}</div>
                </div>
              ))}
            </div>

            {(stats.pendingProperties > 0 || stats.pendingHosts > 0 || stats.pendingPayouts > 0 || stats.pendingPartners > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <button
                  onClick={() => setActiveTab('properties')}
                  className="flex items-center space-x-3 bg-secondary/10 text-secondary rounded-2xl p-5 text-left hover:bg-secondary/20 transition-colors duration-200"
                >
                  <Clock className="w-6 h-6 flex-shrink-0" />
                  <span className="text-sm font-medium">{stats.pendingProperties} hébergement(s) en attente de validation</span>
                </button>
                <button
                  onClick={() => setActiveTab('users')}
                  className="flex items-center space-x-3 bg-secondary/10 text-secondary rounded-2xl p-5 text-left hover:bg-secondary/20 transition-colors duration-200"
                >
                  <ShieldCheck className="w-6 h-6 flex-shrink-0" />
                  <span className="text-sm font-medium">{stats.pendingHosts} hôte(s) en attente de vérification</span>
                </button>
                <button
                  onClick={() => setActiveTab('payouts')}
                  className="flex items-center space-x-3 bg-secondary/10 text-secondary rounded-2xl p-5 text-left hover:bg-secondary/20 transition-colors duration-200"
                >
                  <Wallet className="w-6 h-6 flex-shrink-0" />
                  <span className="text-sm font-medium">{stats.pendingPayouts} demande(s) de versement en attente</span>
                </button>
                <button
                  onClick={() => setActiveTab('partners')}
                  className="flex items-center space-x-3 bg-secondary/10 text-secondary rounded-2xl p-5 text-left hover:bg-secondary/20 transition-colors duration-200"
                >
                  <Briefcase className="w-6 h-6 flex-shrink-0" />
                  <span className="text-sm font-medium">{stats.pendingPartners} partenaire(s) en attente de validation</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="py-3 pr-4">Nom</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Rôle</th>
                  <th className="py-3 pr-4">Vérifié</th>
                  <th className="py-3 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-gray-900">{u.firstName} {u.lastName}</td>
                    <td className="py-3 pr-4 text-gray-600">{u.email}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.accountType}
                        onChange={(e) => changeRole(u.id, e.target.value as AccountType)}
                        className="input w-auto py-1.5 text-sm"
                      >
                        <option value="traveler">Voyageur</option>
                        <option value="host">Hôte</option>
                        <option value="partner">Partenaire</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      {u.accountType === 'host' ? (
                        <button
                          onClick={() => toggleHostVerified(u.id, !u.isVerified)}
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                            u.isVerified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                          }`}
                        >
                          {u.isVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{u.isVerified ? 'Vérifié' : 'À valider'}</span>
                        </button>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <button
                        onClick={() => deleteUser(u.id)}
                        className="p-2 text-gray-400 hover:text-accent transition-colors duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'properties' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="py-3 pr-4">Titre</th>
                  <th className="py-3 pr-4">Hôte</th>
                  <th className="py-3 pr-4">Prix</th>
                  <th className="py-3 pr-4">Publication</th>
                  <th className="py-3 pr-4">Mis en avant</th>
                  <th className="py-3 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {properties.map((p) => (
                  <tr key={p.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-gray-900">{p.title}</td>
                    <td className="py-3 pr-4 text-gray-600">
                      {p.hostName}
                      {p.hostEmail && !p.hostVerified && (
                        <span className="ml-2 text-xs text-secondary">(hôte non vérifié)</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-gray-600">{p.price}€</td>
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => togglePublished(p.id, !p.isPublished)}
                        className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                          p.isPublished ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                        }`}
                      >
                        {p.isPublished ? <ShieldCheck className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                        <span>{p.isPublished ? 'Publiée' : 'À valider'}</span>
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        onClick={() => toggleFeatured(p.id, !p.featured)}
                        className={`p-1.5 rounded-lg transition-colors duration-200 ${
                          p.featured ? 'text-secondary' : 'text-gray-300 hover:text-gray-400'
                        }`}
                        title="Mettre en avant"
                      >
                        <Star className={`w-5 h-5 ${p.featured ? 'fill-secondary' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <button
                        onClick={() => deleteProperty(p.id)}
                        className="p-2 text-gray-400 hover:text-accent transition-colors duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="py-3 pr-4">Hébergement</th>
                  <th className="py-3 pr-4">Voyageur</th>
                  <th className="py-3 pr-4">Dates</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Statut</th>
                  <th className="py-3 pr-4">Paiement</th>
                  <th className="py-3 pr-4">Remboursement</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-gray-900">{b.propertyTitle}</td>
                    <td className="py-3 pr-4 text-gray-600">{b.travelerName}</td>
                    <td className="py-3 pr-4 text-gray-600">
                      {new Date(b.checkIn).toLocaleDateString('fr-FR')} - {new Date(b.checkOut).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3 pr-4 text-gray-600">{b.total}€</td>
                    <td className="py-3 pr-4 text-gray-600">{b.status}</td>
                    <td className="py-3 pr-4 text-gray-600">{b.paymentStatus}</td>
                    <td className="py-3 pr-4">
                      {b.refundStatus === 'requested' ? (
                        <button
                          onClick={() => markRefunded(b.id)}
                          className="text-xs px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors duration-200"
                        >
                          À rembourser
                        </button>
                      ) : b.refundStatus === 'refunded' ? (
                        <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-700">Remboursé</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <span>Avis clients ({reviews.length})</span>
            </h2>
            {reviews.length === 0 ? (
              <p className="text-gray-600">Aucun avis pour le moment.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-semibold text-gray-900">{review.author}</span>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < review.rating ? 'text-secondary fill-secondary' : 'text-gray-300'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-gray-500 mb-1">{review.propertyTitle}</p>
                      <p className="text-sm text-gray-700">{review.comment}</p>
                    </div>
                    <button
                      onClick={() => deleteReview(review.id)}
                      className="p-2 text-gray-400 hover:text-accent transition-colors duration-200 flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'payouts' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center space-x-2">
              <Wallet className="w-5 h-5 text-primary" />
              <span>Demandes de versement ({payouts.length})</span>
            </h2>
            {payouts.length === 0 ? (
              <p className="text-gray-600">Aucune demande de versement pour le moment.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-100">
                    <th className="py-3 pr-4">Hôte</th>
                    <th className="py-3 pr-4">Montant</th>
                    <th className="py-3 pr-4">Demandé le</th>
                    <th className="py-3 pr-4">Statut</th>
                    <th className="py-3 pr-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((payout) => (
                    <tr key={payout.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-gray-900">{payout.hostName}</div>
                        <div className="text-xs text-gray-500">{payout.hostEmail}</div>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-gray-900">{payout.amount}€</td>
                      <td className="py-3 pr-4 text-gray-600">{new Date(payout.createdAt).toLocaleDateString('fr-FR')}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                            payout.status === 'paid'
                              ? 'bg-green-100 text-green-700'
                              : payout.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {payout.status === 'paid' ? 'Versé' : payout.status === 'rejected' ? 'Rejeté' : 'En attente'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {payout.status === 'requested' && (
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => updatePayoutStatus(payout.id, 'paid')}
                              className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors duration-200"
                            >
                              Marquer versé
                            </button>
                            <button
                              onClick={() => updatePayoutStatus(payout.id, 'rejected')}
                              className="text-xs px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                            >
                              Rejeter
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'partners' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 overflow-x-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center space-x-2">
              <Briefcase className="w-5 h-5 text-primary" />
              <span>Comptes partenaires ({partners.length})</span>
            </h2>
            {partners.length === 0 ? (
              <p className="text-gray-600">Aucun partenaire pour le moment.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b border-gray-100">
                    <th className="py-3 pr-4">Entreprise</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Statut</th>
                    <th className="py-3 pr-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {partners.map((partner) => (
                    <tr key={partner.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-3 pr-4 font-medium text-gray-900">
                        {partner.companyName}
                        {partner.website && (
                          <div className="text-xs text-gray-500 font-normal">{partner.website}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-gray-600">{partnerTypeLabels[partner.partnerType]}</td>
                      <td className="py-3 pr-4 text-gray-600">
                        <div>{partner.contactName}</div>
                        <div className="text-xs text-gray-500">{partner.email}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                            partner.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : partner.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {partner.status === 'approved' ? 'Validé' : partner.status === 'rejected' ? 'Refusé' : 'En attente'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {partner.status !== 'approved' && (
                            <button
                              onClick={() => updatePartnerStatus(partner.id, 'approved')}
                              className="inline-flex items-center space-x-1 text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors duration-200"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Valider</span>
                            </button>
                          )}
                          {partner.status !== 'rejected' && (
                            <button
                              onClick={() => updatePartnerStatus(partner.id, 'rejected')}
                              className="inline-flex items-center space-x-1 text-xs px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Refuser</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'support' && <AdminSupportInbox />}
        {activeTab === 'travel' && <TravelOffersManager />}
        {activeTab === 'newsletter' && <AdminNewsletter />}

        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl shadow-lg p-6 max-w-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-2 flex items-center space-x-2">
              <SettingsIcon className="w-5 h-5 text-primary" />
              <span>Commission de la plateforme</span>
            </h2>
            <p className="text-gray-600 text-sm mb-6">
              Taux actuel : <span className="font-semibold text-gray-900">{commissionRate}%</span> — prélevé sur
              les revenus des hôtes pour chaque réservation payée.
            </p>
            <div className="flex items-end space-x-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Nouveau taux (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                  className="input"
                />
              </div>
              <button onClick={saveCommissionRate} disabled={savingSettings} className="btn-primary disabled:opacity-60">
                {savingSettings ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
            {settingsMessage && <p className="text-sm text-gray-600 mt-4">{settingsMessage}</p>}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard
