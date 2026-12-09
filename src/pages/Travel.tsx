import { useEffect, useMemo, useState, FormEvent } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plane, CarFront, Car, Ticket, Search, Bell, Star, Check, Clock, Zap, ArrowRight } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { formatPrice, formatDuration, todayInput } from '../lib/format'
import { TravelKind, TravelOffer } from '../types'
import { useAuth } from '../context/AuthContext'
import TravelBookingModal from '../components/TravelBookingModal'

interface KindConfig {
  title: string
  subtitle: string
  icon: typeof Plane
  cityLabel: string
  cityPlaceholder: string
  priceUnit: string
}

const CONFIG: Record<TravelKind, KindConfig> = {
  flight: {
    title: 'Vols',
    subtitle: 'Comparez les compagnies et réservez votre billet au meilleur prix.',
    icon: Plane,
    cityLabel: 'Départ',
    cityPlaceholder: 'Douala',
    priceUnit: '/ passager',
  },
  car: {
    title: 'Location de voitures',
    subtitle: 'Retrait et dépôt flexibles, annulation gratuite sur la plupart des offres.',
    icon: CarFront,
    cityLabel: 'Lieu de retrait',
    cityPlaceholder: 'Douala',
    priceUnit: '/ jour',
  },
  taxi: {
    title: 'Taxis aéroport',
    subtitle: 'Réservez votre transfert à l’avance : prix fixe, chauffeur qui vous attend.',
    icon: Car,
    cityLabel: 'Aéroport',
    cityPlaceholder: 'Aéroport de Douala',
    priceUnit: '/ trajet',
  },
  attraction: {
    title: 'Attractions et activités',
    subtitle: 'Visites, billets de musée, accès coupe-file : réservez vos activités sur place.',
    icon: Ticket,
    cityLabel: 'Ville',
    cityPlaceholder: 'Kribi',
    priceUnit: '/ personne',
  },
}

const TravelPage = ({ kind }: { kind: TravelKind }) => {
  const config = CONFIG[kind]
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [city, setCity] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState(todayInput())
  const [endDate, setEndDate] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [freeCancellation, setFreeCancellation] = useState(false)
  const [skipTheLine, setSkipTheLine] = useState(false)
  const [sortBy, setSortBy] = useState<'price' | 'duration' | 'departure' | 'rating'>('price')
  const [companyFilter, setCompanyFilter] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)

  const [places, setPlaces] = useState<string[]>([])
  const [offers, setOffers] = useState<TravelOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<TravelOffer | null>(null)

  const [alertPrice, setAlertPrice] = useState('')
  const [alertMessage, setAlertMessage] = useState<string | null>(null)

  const search = () => {
    const params = new URLSearchParams({ kind })
    if (city.trim()) params.set('city', city.trim())
    if (kind === 'flight' && destination.trim()) params.set('destination', destination.trim())
    if (freeCancellation) params.set('freeCancellation', 'true')
    if (skipTheLine) params.set('skipTheLine', 'true')
    setLoading(true)
    setError(null)
    apiFetch<{ offers: TravelOffer[] }>(`/travel/offers?${params.toString()}`, { auth: true })
      .then((d) => setOffers(d.offers))
      .catch((err) => {
        setOffers([])
        setError(err instanceof ApiError ? err.message : 'Impossible de charger les offres.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    // Réinitialise la page lorsqu'on passe d'un type d'offre à un autre.
    setCity('')
    setDestination('')
    setCompanyFilter(null)
    setCategoryFilter(null)
    setOffers([])
    apiFetch<{ places: string[] }>(`/travel/places?kind=${kind}`)
      .then((d) => setPlaces(d.places))
      .catch(() => setPlaces([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  useEffect(() => {
    search()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, freeCancellation, skipTheLine, user])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    search()
  }

  // Comparaison des compagnies : prix le plus bas par compagnie.
  const companies = useMemo(() => {
    const map = new Map<string, number>()
    for (const o of offers) {
      const p = o.memberPrice ?? o.price
      map.set(o.company, Math.min(map.get(o.company) ?? Infinity, p))
    }
    return [...map.entries()].sort((a, b) => a[1] - b[1])
  }, [offers])

  const categories = useMemo(
    () => [...new Set(offers.map((o) => o.category).filter((c): c is string => !!c))].sort(),
    [offers]
  )

  const visible = useMemo(() => {
    const list = offers
      .filter((o) => !companyFilter || o.company === companyFilter)
      .filter((o) => !categoryFilter || o.category === categoryFilter)
    return [...list].sort((a, b) => {
      if (sortBy === 'duration') return (a.durationMinutes ?? 0) - (b.durationMinutes ?? 0)
      if (sortBy === 'departure') return (a.departTime ?? '').localeCompare(b.departTime ?? '')
      if (sortBy === 'rating') return b.rating - a.rating
      return (a.memberPrice ?? a.price) - (b.memberPrice ?? b.price)
    })
  }, [offers, companyFilter, categoryFilter, sortBy])

  const handleBook = (offer: TravelOffer) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    setSelected(offer)
  }

  const createAlert = async () => {
    setAlertMessage(null)
    if (!user) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    if (!city.trim() || !destination.trim() || !Number(alertPrice)) {
      setAlertMessage('Renseignez le départ, la destination et un prix maximum.')
      return
    }
    try {
      const data = await apiFetch<{ alert: { triggered: boolean; currentPrice: number | null } }>('/travel/alerts', {
        method: 'POST',
        auth: true,
        body: { origin: city.trim(), destination: destination.trim(), maxPrice: Number(alertPrice) },
      })
      setAlertMessage(
        data.alert.triggered
          ? `Alerte créée — bonne nouvelle, un vol est déjà à ${formatPrice(data.alert.currentPrice ?? 0)} !`
          : 'Alerte créée. Vous la retrouverez dans votre tableau de bord, mise à jour à chaque visite.'
      )
      setAlertPrice('')
    } catch (err) {
      setAlertMessage(err instanceof ApiError ? err.message : "Impossible de créer l'alerte.")
    }
  }

  const Icon = config.icon
  const listId = `places-${kind}`

  return (
    <div className="min-h-screen bg-surface">
      <section className="hero-pattern py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex flex-wrap gap-2 mb-8">
            {(Object.keys(CONFIG) as TravelKind[]).map((k) => {
              const C = CONFIG[k]
              const href = { flight: '/flights', car: '/car-rentals', taxi: '/airport-taxis', attraction: '/attractions' }[k]
              return (
                <Link
                  key={k}
                  to={href}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    k === kind ? 'bg-primary text-white' : 'bg-white text-gray-700 hover:bg-primary/10'
                  }`}
                >
                  <C.icon className="w-4 h-4" /> {C.title}
                </Link>
              )
            })}
            <Link to="/properties" className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-white text-gray-700 hover:bg-primary/10">
              Hébergements
            </Link>
          </nav>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Icon className="w-9 h-9 text-primary" /> {config.title}
          </motion.h1>
          <p className="text-lg text-gray-600 mb-8">{config.subtitle}</p>

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-6">
            <datalist id={listId}>
              {places.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className={kind === 'flight' ? '' : 'md:col-span-2'}>
                <label className="block text-sm font-medium text-gray-700 mb-2">{config.cityLabel}</label>
                <input list={listId} value={city} onChange={(e) => setCity(e.target.value)} placeholder={config.cityPlaceholder} className="input" />
              </div>
              {kind === 'flight' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Destination</label>
                  <input list={listId} value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Paris" className="input" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{kind === 'car' ? 'Retrait le' : 'Date'}</label>
                <input type="date" min={todayInput()} value={date} onChange={(e) => setDate(e.target.value)} className="input" />
              </div>
              {kind === 'car' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Dépôt le</label>
                  <input type="date" min={date} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{kind === 'attraction' ? 'Billets' : 'Passagers'}</label>
                  <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="input">
                    {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-end">
                <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
                  <Search className="w-5 h-5" /> Rechercher
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 mt-4">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" checked={freeCancellation} onChange={(e) => setFreeCancellation(e.target.checked)} className="accent-primary" />
                Annulation gratuite
              </label>
              {kind === 'attraction' && (
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={skipTheLine} onChange={(e) => setSkipTheLine(e.target.checked)} className="accent-primary" />
                  Accès coupe-file
                </label>
              )}
            </div>
          </form>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {kind === 'flight' && (
          <div className="bg-white rounded-2xl shadow p-5 mb-6 flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1">
              <p className="font-semibold text-gray-900 flex items-center gap-2"><Bell className="w-5 h-5 text-secondary" /> Alerte de prix</p>
              <p className="text-sm text-gray-600">Soyez prévenu dans l'appli quand le trajet {city || '…'} → {destination || '…'} passe sous votre budget.</p>
            </div>
            <input type="number" min={1} value={alertPrice} onChange={(e) => setAlertPrice(e.target.value)} placeholder="Prix max." className="input md:w-40" />
            <button onClick={createAlert} className="btn-secondary whitespace-nowrap">Créer l'alerte</button>
            {alertMessage && <p className="text-sm text-gray-700 md:basis-full">{alertMessage}</p>}
          </div>
        )}

        {companies.length > 1 && (
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 mb-2">
              {kind === 'flight' ? 'Comparer les compagnies' : 'Comparer les prestataires'} (prix le plus bas)
            </p>
            <div className="flex gap-3 overflow-x-auto pb-1">
              <button
                onClick={() => setCompanyFilter(null)}
                className={`px-4 py-3 rounded-xl border text-sm whitespace-nowrap ${!companyFilter ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 bg-white'}`}
              >
                Toutes
              </button>
              {companies.map(([company, price]) => (
                <button
                  key={company}
                  onClick={() => setCompanyFilter(company === companyFilter ? null : company)}
                  className={`px-4 py-3 rounded-xl border text-left whitespace-nowrap ${company === companyFilter ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white'}`}
                >
                  <span className="block text-sm font-semibold text-gray-900">{company}</span>
                  <span className="block text-xs text-gray-600">dès {formatPrice(price)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <p className="text-gray-600">{loading ? 'Recherche…' : `${visible.length} offre${visible.length > 1 ? 's' : ''}`}</p>
          <div className="flex items-center gap-3">
            {categories.length > 1 && (
              <select value={categoryFilter ?? ''} onChange={(e) => setCategoryFilter(e.target.value || null)} className="input w-auto">
                <option value="">Toutes catégories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="input w-auto">
              <option value="price">Prix le plus bas</option>
              {kind === 'flight' && <option value="duration">Durée la plus courte</option>}
              {kind === 'flight' && <option value="departure">Heure de départ</option>}
              <option value="rating">Mieux notés</option>
            </select>
          </div>
        </div>

        {error ? (
          <div className="bg-white rounded-2xl shadow p-10 text-center text-gray-600">{error}</div>
        ) : loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-10 text-center text-gray-600">Aucune offre ne correspond à votre recherche.</div>
        ) : (
          <div className="space-y-4">
            {visible.map((offer) => (
              <div key={offer.id} className="bg-white rounded-2xl shadow hover:shadow-lg transition-shadow p-5 flex flex-col md:flex-row gap-5">
                {offer.image && <img src={offer.image} alt={offer.title} className="w-full md:w-48 h-32 object-cover rounded-xl" />}
                <div className="flex-1">
                  {kind === 'flight' ? (
                    <div className="flex items-center gap-4 mb-2">
                      <div className="text-center">
                        <p className="text-xl font-bold text-gray-900">{offer.departTime}</p>
                        <p className="text-sm text-gray-600">{offer.city}</p>
                      </div>
                      <div className="flex-1 flex flex-col items-center text-xs text-gray-500">
                        <span>{formatDuration(offer.durationMinutes)}</span>
                        <div className="w-full flex items-center"><div className="flex-1 border-t border-gray-300" /><Plane className="w-4 h-4 mx-1 text-primary" /><div className="flex-1 border-t border-gray-300" /></div>
                        <span>{offer.category}</span>
                      </div>
                      <div className="text-center">
                        <p className="text-xl font-bold text-gray-900">{offer.arriveTime}</p>
                        <p className="text-sm text-gray-600">{offer.destination}</p>
                      </div>
                    </div>
                  ) : (
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{offer.title}</h3>
                  )}
                  <p className="text-sm text-gray-600 mb-2">
                    {offer.company}
                    {kind !== 'flight' && offer.category ? ` · ${offer.category}` : ''}
                    {kind !== 'flight' ? ` · ${offer.city}` : ''}
                    {kind === 'car' || kind === 'taxi' ? ` · ${offer.capacity} places` : ''}
                  </p>
                  {offer.description && <p className="text-sm text-gray-500 mb-2">{offer.description}</p>}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {offer.rating > 0 && (
                      <span className="inline-flex items-center gap-1 text-gray-700"><Star className="w-3.5 h-3.5 text-secondary fill-secondary" /> {offer.rating.toFixed(1)}</span>
                    )}
                    {offer.freeCancellation && <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded"><Check className="w-3 h-3" /> Annulation gratuite</span>}
                    {offer.flexibleDropoff && <span className="text-primary bg-primary/10 px-2 py-0.5 rounded">Dépôt dans une autre agence possible</span>}
                    {offer.skipTheLine && <span className="inline-flex items-center gap-1 text-secondary bg-secondary/10 px-2 py-0.5 rounded"><Zap className="w-3 h-3" /> Coupe-file</span>}
                    {kind === 'taxi' && <span className="inline-flex items-center gap-1 text-gray-700 bg-gray-100 px-2 py-0.5 rounded"><Clock className="w-3 h-3" /> Prix fixe, réservé à l'avance</span>}
                    {offer.loyaltyEligible && <span className="text-secondary bg-secondary/10 px-2 py-0.5 rounded">HomeSweet Club</span>}
                  </div>
                </div>
                <div className="md:w-48 flex md:flex-col items-center md:items-end justify-between gap-2">
                  <div className="text-right">
                    {offer.memberPrice && <p className="text-sm text-gray-400 line-through">{formatPrice(offer.price)}</p>}
                    <p className="text-2xl font-bold text-primary">{formatPrice(offer.memberPrice ?? offer.price)}</p>
                    <p className="text-xs text-gray-500">{config.priceUnit}</p>
                  </div>
                  <button onClick={() => handleBook(offer)} className="btn-primary flex items-center gap-2">
                    Réserver <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <TravelBookingModal
          offer={selected}
          initialDate={date}
          initialEndDate={endDate}
          initialQuantity={Math.min(quantity, kind === 'taxi' ? selected.capacity : 9)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

export default TravelPage
