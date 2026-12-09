import { useEffect, useState } from 'react'
import { BarChart3, Star } from 'lucide-react'
import { apiFetch } from '../../lib/api'
import { formatPrice } from '../../lib/format'

interface PropertyStats {
  propertyId: string
  title: string
  bookings: number
  cancellations: number
  nightsBooked: number
  occupancyRate: number
  revenue: number
  averageBookingValue: number
  averageRating: number | null
  reviewCount: number
}

interface StatsResponse {
  days: number
  totals: { bookings: number; cancellations: number; nightsBooked: number; revenue: number; occupancyRate: number }
  properties: PropertyStats[]
}

// Statistiques de performance par établissement sur une période glissante.
const HostStats = () => {
  const [days, setDays] = useState(90)
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    apiFetch<StatsResponse>(`/host/stats?days=${days}`, { auth: true })
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false))
  }, [days])

  const tiles = stats
    ? [
        { label: 'Réservations', value: String(stats.totals.bookings) },
        { label: 'Annulations', value: String(stats.totals.cancellations) },
        { label: 'Nuits occupées', value: String(stats.totals.nightsBooked) },
        { label: "Taux d'occupation", value: `${stats.totals.occupancyRate} %` },
        { label: "Chiffre d'affaires payé", value: formatPrice(stats.totals.revenue) },
      ]
    : []

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary" /> Statistiques</h2>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="input w-auto">
          <option value={30}>30 derniers jours</option>
          <option value={90}>90 derniers jours</option>
          <option value={365}>12 derniers mois</option>
        </select>
      </div>

      {loading ? (
        <p className="text-gray-500">Chargement…</p>
      ) : !stats ? (
        <p className="text-gray-600">Statistiques indisponibles.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            {tiles.map((t) => (
              <div key={t.label} className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs text-gray-500">{t.label}</p>
                <p className="text-xl font-bold text-gray-900">{t.value}</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-200">
                  <th className="py-3 pr-4">Établissement</th>
                  <th className="py-3 pr-4 text-right">Réserv.</th>
                  <th className="py-3 pr-4 text-right">Annul.</th>
                  <th className="py-3 pr-4">Occupation</th>
                  <th className="py-3 pr-4 text-right">CA payé</th>
                  <th className="py-3 pr-4 text-right">Panier moyen</th>
                  <th className="py-3 text-right">Note</th>
                </tr>
              </thead>
              <tbody>
                {stats.properties.map((p) => (
                  <tr key={p.propertyId} className="border-b border-gray-100">
                    <td className="py-3 pr-4 font-medium text-gray-900">{p.title}</td>
                    <td className="py-3 pr-4 text-right">{p.bookings}</td>
                    <td className="py-3 pr-4 text-right">{p.cancellations}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-100 rounded-full h-2">
                          <div className="bg-primary h-2 rounded-full" style={{ width: `${p.occupancyRate}%` }} />
                        </div>
                        <span className="text-gray-700">{p.occupancyRate} %</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right">{formatPrice(p.revenue)}</td>
                    <td className="py-3 pr-4 text-right">{formatPrice(p.averageBookingValue)}</td>
                    <td className="py-3 text-right">
                      {p.averageRating ? (
                        <span className="inline-flex items-center gap-1"><Star className="w-3.5 h-3.5 text-secondary fill-secondary" />{p.averageRating} ({p.reviewCount})</span>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

export default HostStats
