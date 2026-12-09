import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, BellRing, Trash2, TrendingDown } from 'lucide-react'
import { apiFetch } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import { PriceAlert } from '../../types'

// Alertes de prix sur les vols : le prix le plus bas actuel est recalculé à
// chaque affichage, et l'alerte est signalée dès qu'il passe sous le budget.
const PriceAlerts = () => {
  const [alerts, setAlerts] = useState<PriceAlert[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch<{ alerts: PriceAlert[] }>('/travel/alerts', { auth: true })
      .then((d) => setAlerts(d.alerts))
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false))
  }, [])

  const remove = async (id: string) => {
    await apiFetch(`/travel/alerts/${id}`, { method: 'DELETE', auth: true }).catch(() => undefined)
    setAlerts((prev) => prev.filter((a) => a.id !== id))
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-secondary" /> Alertes de prix
        </h2>
        <Link to="/flights" className="text-sm text-primary hover:underline">+ Nouvelle alerte</Link>
      </div>
      {loading ? (
        <p className="text-gray-500">Chargement…</p>
      ) : alerts.length === 0 ? (
        <p className="text-gray-600">
          Aucune alerte. Créez-en une depuis la <Link to="/flights" className="text-primary hover:underline">recherche de vols</Link>.
        </p>
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`p-4 rounded-xl flex items-center justify-between ${a.triggered ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}
            >
              <div className="flex items-center gap-3">
                {a.triggered ? <BellRing className="w-5 h-5 text-green-600" /> : <Bell className="w-5 h-5 text-gray-400" />}
                <div>
                  <p className="font-semibold text-gray-900">{a.origin} → {a.destination}</p>
                  <p className="text-sm text-gray-600">
                    Budget max. {formatPrice(a.maxPrice)} · Prix actuel :{' '}
                    {a.currentPrice !== null ? formatPrice(a.currentPrice) : 'aucun vol'}
                  </p>
                  {a.triggered && (
                    <p className="text-sm text-green-700 font-medium flex items-center gap-1">
                      <TrendingDown className="w-4 h-4" /> Le prix est sous votre budget !{' '}
                      <Link to="/flights" className="underline">Voir les vols</Link>
                    </p>
                  )}
                </div>
              </div>
              <button onClick={() => remove(a.id)} className="p-2 text-gray-400 hover:text-accent" aria-label="Supprimer l'alerte">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default PriceAlerts
