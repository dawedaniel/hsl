import { useEffect, useState, FormEvent } from 'react'
import { Plus, Pencil, Ban, X } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { formatPrice } from '../lib/format'
import { TravelKind, TravelOffer } from '../types'

const KIND_LABELS: Record<TravelKind, string> = {
  flight: 'Vol',
  car: 'Voiture',
  taxi: 'Taxi aéroport',
  attraction: 'Activité',
}

interface FormState {
  kind: TravelKind
  title: string
  company: string
  city: string
  destination: string
  departTime: string
  arriveTime: string
  durationMinutes: string
  price: string
  capacity: string
  category: string
  description: string
  image: string
  freeCancellation: boolean
  skipTheLine: boolean
  flexibleDropoff: boolean
  loyaltyEligible: boolean
  isActive: boolean
}

const empty: FormState = {
  kind: 'flight', title: '', company: '', city: '', destination: '', departTime: '', arriveTime: '',
  durationMinutes: '', price: '', capacity: '1', category: '', description: '', image: '',
  freeCancellation: true, skipTheLine: false, flexibleDropoff: false, loyaltyEligible: false, isActive: true,
}

const toForm = (o: TravelOffer): FormState => ({
  kind: o.kind, title: o.title, company: o.company, city: o.city, destination: o.destination ?? '',
  departTime: o.departTime ?? '', arriveTime: o.arriveTime ?? '', durationMinutes: o.durationMinutes ? String(o.durationMinutes) : '',
  price: String(o.price), capacity: String(o.capacity), category: o.category ?? '', description: o.description ?? '',
  image: o.image ?? '', freeCancellation: o.freeCancellation, skipTheLine: o.skipTheLine, flexibleDropoff: o.flexibleDropoff,
  loyaltyEligible: o.loyaltyEligible, isActive: o.isActive,
})

// Publication et gestion des offres voyage (vols, voitures, taxis,
// activités) par les partenaires validés et par l'administration.
const TravelOffersManager = () => {
  const [offers, setOffers] = useState<TravelOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    apiFetch<{ offers: TravelOffer[] }>('/travel/manage/offers', { auth: true })
      .then((d) => {
        setOffers(d.offers)
        setLoadError(null)
      })
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Chargement impossible.'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setError(null)
    const body = {
      ...form,
      price: Number(form.price),
      capacity: Number(form.capacity),
      durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
    }
    try {
      if (editingId) {
        await apiFetch(`/travel/manage/offers/${editingId}`, { method: 'PUT', auth: true, body })
      } else {
        await apiFetch('/travel/manage/offers', { method: 'POST', auth: true, body })
      }
      setForm(null)
      setEditingId(null)
      load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.')
    }
  }

  const deactivate = async (o: TravelOffer) => {
    if (!window.confirm(`Retirer l'offre « ${o.title} » de la vente ?`)) return
    await apiFetch(`/travel/manage/offers/${o.id}`, { method: 'DELETE', auth: true }).catch(() => undefined)
    load()
  }

  const field = (key: keyof FormState, placeholder: string, type = 'text') => (
    <input
      type={type}
      value={form ? String(form[key]) : ''}
      onChange={(e) => form && setForm({ ...form, [key]: e.target.value })}
      placeholder={placeholder}
      className="input"
    />
  )

  const check = (key: keyof FormState, label: string) => (
    <label className="inline-flex items-center gap-2 text-sm text-gray-700">
      <input type="checkbox" checked={!!form?.[key]} onChange={(e) => form && setForm({ ...form, [key]: e.target.checked })} className="accent-primary" />
      {label}
    </label>
  )

  if (loadError) {
    return <div className="bg-white rounded-2xl shadow-lg p-6 text-gray-600">{loadError}</div>
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Offres voyage ({offers.length})</h2>
        <button onClick={() => { setForm(empty); setEditingId(null); setError(null) }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Nouvelle offre
        </button>
      </div>

      {form && (
        <form onSubmit={submit} className="border border-gray-200 rounded-2xl p-5 mb-6 space-y-4 relative">
          <button type="button" onClick={() => setForm(null)} className="absolute top-4 right-4 text-gray-400" aria-label="Fermer"><X className="w-5 h-5" /></button>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KIND_LABELS) as TravelKind[]).map((k) => (
              <button key={k} type="button" onClick={() => setForm({ ...form, kind: k })} className={`px-3 py-1.5 rounded-full text-sm border ${form.kind === k ? 'bg-primary text-white border-primary' : 'border-gray-200'}`}>
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {field('title', form.kind === 'flight' ? 'Titre (ex. Douala → Paris)' : 'Titre / modèle')}
            {field('company', form.kind === 'flight' ? 'Compagnie' : 'Société')}
            {field('city', form.kind === 'flight' ? 'Ville de départ' : form.kind === 'taxi' ? 'Aéroport' : 'Ville')}
            {form.kind === 'flight' && field('destination', 'Destination')}
            {form.kind === 'flight' && field('departTime', 'Départ (HH:MM)')}
            {form.kind === 'flight' && field('arriveTime', 'Arrivée (HH:MM)')}
            {form.kind === 'flight' && field('durationMinutes', 'Durée (minutes)', 'number')}
            {field('price', form.kind === 'car' ? 'Prix par jour' : form.kind === 'taxi' ? 'Prix du trajet' : 'Prix unitaire', 'number')}
            {form.kind !== 'flight' && field('capacity', 'Places / passagers', 'number')}
            {field('category', form.kind === 'flight' ? 'Cabine' : 'Catégorie')}
            {field('image', "URL d'image (optionnel)")}
          </div>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={2} className="input" />
          <div className="flex flex-wrap gap-4">
            {check('freeCancellation', 'Annulation gratuite')}
            {form.kind === 'attraction' && check('skipTheLine', 'Coupe-file')}
            {form.kind === 'car' && check('flexibleDropoff', 'Dépôt dans une autre agence')}
            {check('loyaltyEligible', 'HomeSweet Club')}
            {check('isActive', 'En vente')}
          </div>
          {error && <p className="text-sm text-accent">{error}</p>}
          <button type="submit" className="btn-primary">{editingId ? 'Enregistrer' : "Publier l'offre"}</button>
        </form>
      )}

      {loading ? (
        <p className="text-gray-500">Chargement…</p>
      ) : offers.length === 0 ? (
        <p className="text-gray-600">Aucune offre publiée.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-200">
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Offre</th>
                <th className="py-2 pr-3">Société</th>
                <th className="py-2 pr-3 text-right">Prix</th>
                <th className="py-2 pr-3">Statut</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id} className="border-b border-gray-100">
                  <td className="py-2 pr-3">{KIND_LABELS[o.kind]}</td>
                  <td className="py-2 pr-3 font-medium text-gray-900">{o.title}<span className="block text-xs text-gray-500">{o.city}{o.destination ? ` → ${o.destination}` : ''}</span></td>
                  <td className="py-2 pr-3">{o.company}</td>
                  <td className="py-2 pr-3 text-right">{formatPrice(o.price)}</td>
                  <td className="py-2 pr-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${o.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{o.isActive ? 'En vente' : 'Retirée'}</span>
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <button onClick={() => { setForm(toForm(o)); setEditingId(o.id); setError(null) }} className="p-2 text-gray-500 hover:text-primary" aria-label="Modifier"><Pencil className="w-4 h-4" /></button>
                    {o.isActive && <button onClick={() => deactivate(o)} className="p-2 text-gray-500 hover:text-accent" aria-label="Retirer"><Ban className="w-4 h-4" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default TravelOffersManager
