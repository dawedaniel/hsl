import { useEffect, useState, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Scale, Check, X, Star } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { formatPrice, PAYMENT_METHOD_LABELS } from '../lib/format'
import { PropertyDetail } from '../types'
import { useCompare } from '../context/CompareContext'

// Tableau comparatif côte à côte des hébergements sélectionnés.
const Compare = () => {
  const { items, toggleCompare, clearCompare } = useCompare()
  const [details, setDetails] = useState<PropertyDetail[]>([])
  const [loading, setLoading] = useState(true)

  const ids = items.map((p) => p.id).join(',')
  useEffect(() => {
    if (!ids) {
      setDetails([])
      setLoading(false)
      return
    }
    setLoading(true)
    Promise.all(
      ids.split(',').map((id) =>
        apiFetch<{ property: PropertyDetail }>(`/properties/${id}`)
          .then((d) => d.property)
          .catch(() => null)
      )
    )
      .then((list) => setDetails(list.filter((p): p is PropertyDetail => p !== null)))
      .finally(() => setLoading(false))
  }, [ids])

  const allAmenities = Array.from(new Set(details.flatMap((p) => p.amenities))).sort()

  const yesNo = (value: boolean | undefined) =>
    value ? <Check className="w-5 h-5 text-green-600 mx-auto" /> : <X className="w-5 h-5 text-gray-300 mx-auto" />

  const rows: { label: string; render: (p: PropertyDetail) => ReactNode }[] = [
    { label: 'Prix / nuit', render: (p) => <span className="font-bold text-primary">{formatPrice(p.price)}</span> },
    {
      label: 'Promotion en cours',
      render: (p) => (p.promotion ? <span className="text-secondary font-semibold">-{p.promotion.discountPercent} %</span> : '—'),
    },
    {
      label: 'Note',
      render: (p) =>
        p.rating > 0 ? (
          <span className="inline-flex items-center gap-1">
            <Star className="w-4 h-4 text-secondary fill-secondary" />
            {p.rating} ({p.reviews} avis)
          </span>
        ) : (
          '—'
        ),
    },
    { label: 'Localisation', render: (p) => p.location },
    { label: 'Type', render: (p) => p.type },
    { label: 'Voyageurs max.', render: (p) => p.guests },
    { label: 'Chambres', render: (p) => p.rooms },
    { label: 'Salles de bain', render: (p) => p.bathrooms },
    { label: 'Annulation gratuite', render: (p) => yesNo(p.freeCancellation) },
    { label: 'Réservation instantanée', render: (p) => yesNo(p.instantBook) },
    { label: 'Tarif non remboursable', render: (p) => (p.nonRefundableDiscount ? `-${p.nonRefundableDiscount} %` : '—') },
    { label: 'HomeSweet Club', render: (p) => yesNo(p.loyaltyEligible) },
    { label: 'Langues parlées', render: (p) => (p.languages?.length ? p.languages.join(', ') : '—') },
    {
      label: 'Paiement',
      render: (p) => (p.paymentMethods?.length ? p.paymentMethods.map((m) => PAYMENT_METHOD_LABELS[m] ?? m).join(', ') : 'En ligne'),
    },
  ]

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-2xl shadow-lg p-12 max-w-md">
          <Scale className="w-12 h-12 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Aucun hébergement à comparer</h1>
          <p className="text-gray-600 mb-6">Cliquez sur « Comparer » sur 2 ou 3 hébergements pour les voir côte à côte.</p>
          <Link to="/properties" className="btn-primary">Parcourir les hébergements</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Scale className="w-8 h-8 text-primary" /> Comparer les hébergements
          </h1>
          <button onClick={clearCompare} className="text-sm text-gray-500 hover:text-accent">Tout retirer</button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="p-4 w-48" />
                  {details.map((p) => (
                    <th key={p.id} className="p-4 align-top text-left min-w-[220px]">
                      <img src={p.images[0] || p.image} alt={p.title} className="w-full h-32 object-cover rounded-xl mb-3" />
                      <Link to={`/property/${p.id}`} className="font-semibold text-gray-900 hover:text-primary block">
                        {p.title}
                      </Link>
                      <button onClick={() => toggleCompare(p)} className="text-xs text-gray-500 hover:text-accent mt-1">
                        Retirer
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-t border-gray-100">
                    <td className="p-4 font-medium text-gray-700">{row.label}</td>
                    {details.map((p) => (
                      <td key={p.id} className="p-4 text-gray-900">{row.render(p)}</td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-gray-200 bg-gray-50">
                  <td className="p-4 font-semibold text-gray-900" colSpan={details.length + 1}>Équipements</td>
                </tr>
                {allAmenities.map((amenity) => (
                  <tr key={amenity} className="border-t border-gray-100">
                    <td className="p-4 text-gray-700">{amenity}</td>
                    {details.map((p) => (
                      <td key={p.id} className="p-4">{yesNo(p.amenities.includes(amenity))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Compare
