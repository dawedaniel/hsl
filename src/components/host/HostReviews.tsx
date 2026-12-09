import { useEffect, useState } from 'react'
import { Star, BadgeCheck } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDate } from '../../lib/format'

interface HostReview {
  id: string
  propertyTitle: string
  author: string
  rating: number
  comment: string
  verified: boolean
  hostReply: string | null
  createdAt: string
}

// Avis reçus par les établissements, avec réponse publique de l'hôte.
const HostReviews = () => {
  const [reviews, setReviews] = useState<HostReview[]>([])
  const [loading, setLoading] = useState(true)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<{ reviews: HostReview[] }>('/host/reviews', { auth: true })
      .then((d) => setReviews(d.reviews))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }, [])

  const average = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : null

  const saveReply = async (review: HostReview) => {
    const reply = drafts[review.id] ?? review.hostReply ?? ''
    setSavingId(review.id)
    try {
      const d = await apiFetch<{ hostReply: string | null }>(`/host/reviews/${review.id}/reply`, { method: 'POST', auth: true, body: { reply } })
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, hostReply: d.hostReply } : r)))
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[review.id]
        return next
      })
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Enregistrement impossible.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Avis clients ({reviews.length})</h2>
        {average && (
          <span className="inline-flex items-center gap-1 text-lg font-semibold">
            <Star className="w-5 h-5 text-secondary fill-secondary" /> {average}
          </span>
        )}
      </div>
      {loading ? (
        <p className="text-gray-500">Chargement…</p>
      ) : reviews.length === 0 ? (
        <p className="text-gray-600">Aucun avis pour le moment.</p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="p-4 border border-gray-200 rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <p className="font-semibold text-gray-900 flex items-center gap-2">
                  {r.author}
                  {r.verified && (
                    <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                      <BadgeCheck className="w-3.5 h-3.5" /> Séjour vérifié
                    </span>
                  )}
                </p>
                <span className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-4 h-4 ${i < r.rating ? 'text-secondary fill-secondary' : 'text-gray-300'}`} />
                  ))}
                </span>
              </div>
              <p className="text-xs text-gray-500 mb-2">{r.propertyTitle} · {formatDate(r.createdAt)}</p>
              <p className="text-gray-700 mb-3">{r.comment}</p>
              <textarea
                value={drafts[r.id] ?? r.hostReply ?? ''}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                placeholder="Répondre publiquement à cet avis…"
                rows={2}
                className="input"
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={() => saveReply(r)}
                  disabled={savingId === r.id || drafts[r.id] === undefined}
                  className="btn-primary text-sm disabled:opacity-50"
                >
                  {r.hostReply ? 'Mettre à jour la réponse' : 'Publier la réponse'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default HostReviews
