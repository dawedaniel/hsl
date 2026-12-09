import { Link, useLocation } from 'react-router-dom'
import { Scale, X } from 'lucide-react'
import { useCompare, MAX_COMPARE } from '../context/CompareContext'

// Barre flottante affichée dès qu'au moins un hébergement est sélectionné
// pour la comparaison.
const CompareBar = () => {
  const { items, toggleCompare, clearCompare } = useCompare()
  const location = useLocation()
  if (items.length === 0 || location.pathname === '/compare') return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-white rounded-2xl shadow-2xl border border-gray-100 px-4 py-3 flex items-center gap-4 max-w-[95vw]">
      <Scale className="w-5 h-5 text-primary flex-shrink-0" />
      <div className="flex items-center gap-2 overflow-x-auto">
        {items.map((p) => (
          <span key={p.id} className="inline-flex items-center gap-1 bg-gray-100 rounded-full pl-3 pr-1 py-1 text-sm whitespace-nowrap">
            <span className="max-w-[140px] truncate">{p.title}</span>
            <button onClick={() => toggleCompare(p)} aria-label={`Retirer ${p.title}`} className="p-0.5 hover:text-accent">
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}
        <span className="text-xs text-gray-500 whitespace-nowrap">{items.length}/{MAX_COMPARE}</span>
      </div>
      <button onClick={clearCompare} className="text-sm text-gray-500 hover:text-gray-700 whitespace-nowrap">Vider</button>
      <Link
        to="/compare"
        className={`btn-primary text-sm whitespace-nowrap ${items.length < 2 ? 'pointer-events-none opacity-50' : ''}`}
      >
        Comparer
      </Link>
    </div>
  )
}

export default CompareBar
