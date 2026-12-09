import { useEffect, useState, FormEvent } from 'react'
import { Tag, Trash2, Plus } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDate } from '../../lib/format'

interface PropertyOption {
  id: string
  title: string
  permissions?: string[]
}

interface HostPromotion {
  id: string
  propertyId: string
  propertyTitle: string
  name: string
  discountPercent: number
  startDate: string
  endDate: string
  minNights: number
  isActive: boolean
}

const PRESETS = [
  { name: 'Offre de dernière minute', discountPercent: 15, minNights: 1 },
  { name: 'Séjour long', discountPercent: 20, minNights: 7 },
  { name: 'Réservation anticipée', discountPercent: 10, minNights: 2 },
]

// Promotions, offres et remises par établissement. Une promotion s'applique
// automatiquement aux séjours dont l'arrivée tombe dans sa période.
const HostPromotions = ({ properties }: { properties: PropertyOption[] }) => {
  const eligible = properties.filter((p) => !p.permissions || p.permissions.includes('promotions'))
  const [promotions, setPromotions] = useState<HostPromotion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ propertyId: '', name: '', discountPercent: '15', startDate: '', endDate: '', minNights: '1' })

  const load = () => {
    setLoading(true)
    apiFetch<{ promotions: HostPromotion[] }>('/host/promotions', { auth: true })
      .then((d) => setPromotions(d.promotions))
      .catch(() => setPromotions([]))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  useEffect(() => {
    if (!form.propertyId && eligible[0]) setForm((f) => ({ ...f, propertyId: eligible[0].id }))
  }, [eligible, form.propertyId])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await apiFetch(`/host/properties/${form.propertyId}/promotions`, {
        method: 'POST',
        auth: true,
        body: { ...form, discountPercent: Number(form.discountPercent), minNights: Number(form.minNights) },
      })
      setForm((f) => ({ ...f, name: '', startDate: '', endDate: '' }))
      load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Création impossible.')
    }
  }

  const toggle = async (p: HostPromotion) => {
    await apiFetch(`/host/promotions/${p.id}`, { method: 'PATCH', auth: true, body: { isActive: !p.isActive } }).catch(() => undefined)
    setPromotions((prev) => prev.map((x) => (x.id === p.id ? { ...x, isActive: !x.isActive } : x)))
  }

  const remove = async (p: HostPromotion) => {
    if (!window.confirm(`Supprimer la promotion « ${p.name} » ?`)) return
    await apiFetch(`/host/promotions/${p.id}`, { method: 'DELETE', auth: true }).catch(() => undefined)
    setPromotions((prev) => prev.filter((x) => x.id !== p.id))
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2"><Tag className="w-5 h-5 text-primary" /> Nouvelle promotion</h2>
        <p className="text-sm text-gray-500 mb-4">La remise s'applique automatiquement aux séjours dont l'arrivée est comprise dans la période.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setForm((f) => ({ ...f, name: p.name, discountPercent: String(p.discountPercent), minNights: String(p.minNights) }))}
              className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
            >
              {p.name} (-{p.discountPercent} %)
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="input" required>
            {eligible.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nom de l'offre" className="input" required />
          <div className="flex items-center gap-2">
            <input type="number" min={1} max={90} value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: e.target.value })} className="input" required />
            <span className="text-gray-500">%</span>
          </div>
          <label className="text-sm text-gray-600">Du
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="input mt-1" required />
          </label>
          <label className="text-sm text-gray-600">Au
            <input type="date" min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="input mt-1" required />
          </label>
          <label className="text-sm text-gray-600">Nuits minimum
            <input type="number" min={1} value={form.minNights} onChange={(e) => setForm({ ...form, minNights: e.target.value })} className="input mt-1" />
          </label>
        </div>
        {error && <p className="text-sm text-accent mt-3">{error}</p>}
        <button type="submit" disabled={eligible.length === 0} className="btn-primary mt-4 inline-flex items-center gap-2 disabled:opacity-50">
          <Plus className="w-4 h-4" /> Créer la promotion
        </button>
      </form>

      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Promotions ({promotions.length})</h2>
        {loading ? (
          <p className="text-gray-500">Chargement…</p>
        ) : promotions.length === 0 ? (
          <p className="text-gray-600">Aucune promotion pour le moment.</p>
        ) : (
          <div className="space-y-3">
            {promotions.map((p) => {
              const expired = new Date(p.endDate) < new Date()
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 border border-gray-200 rounded-xl">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {p.name} <span className="text-accent">-{p.discountPercent} %</span>
                    </p>
                    <p className="text-sm text-gray-500">
                      {p.propertyTitle} · du {formatDate(p.startDate)} au {formatDate(p.endDate)}
                      {p.minNights > 1 ? ` · ${p.minNights} nuits min.` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${expired ? 'bg-gray-100 text-gray-500' : p.isActive ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {expired ? 'Terminée' : p.isActive ? 'Active' : 'En pause'}
                    </span>
                    {!expired && (
                      <button onClick={() => toggle(p)} className="text-sm text-primary hover:underline">
                        {p.isActive ? 'Mettre en pause' : 'Activer'}
                      </button>
                    )}
                    <button onClick={() => remove(p)} className="p-2 text-gray-400 hover:text-accent" aria-label="Supprimer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default HostPromotions
