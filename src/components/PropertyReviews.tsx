import { useEffect, useState, FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Star, BadgeCheck, Reply } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { Review } from '../types'
import { useAuth } from '../context/AuthContext'

interface PropertyReviewsProps {
  propertyId: string
}

// Avis clients réels : affiche les avis déjà laissés par les voyageurs et
// permet à un utilisateur connecté d'en laisser un (ou de modifier le sien).
const PropertyReviews = ({ propertyId }: PropertyReviewsProps) => {
  const { user } = useAuth()
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiFetch<{ reviews: Review[] }>(`/properties/${propertyId}/reviews`)
      .then((data) => {
        if (!cancelled) setReviews(data.reviews)
      })
      .catch(() => {
        if (!cancelled) setReviews([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [propertyId])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSuccess(false)

    if (!comment.trim()) {
      setFormError('Merci de partager quelques mots sur votre séjour.')
      return
    }

    setSubmitting(true)
    try {
      const data = await apiFetch<{ review: Review }>(`/properties/${propertyId}/reviews`, {
        method: 'POST',
        auth: true,
        body: { rating, comment },
      })
      setReviews((prev) => {
        const withoutMine = prev.filter((r) => r.id !== data.review.id)
        return [data.review, ...withoutMine]
      })
      setComment('')
      setSuccess(true)
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Impossible d\'envoyer votre avis.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Avis clients</h2>

      {loading ? (
        <p className="text-gray-500">Chargement des avis...</p>
      ) : reviews.length === 0 ? (
        <p className="text-gray-500 mb-6">Aucun avis pour le moment. Soyez le premier à partager votre expérience !</p>
      ) : (
        <div className="space-y-4 mb-8">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-2xl p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-gray-900 flex items-center gap-2">
                  {review.author}
                  {review.verified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                      <BadgeCheck className="w-3.5 h-3.5" /> Séjour vérifié
                    </span>
                  )}
                </span>
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < review.rating ? 'text-secondary fill-secondary' : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-gray-600">{review.comment}</p>
              <p className="text-xs text-gray-400 mt-2">
                {new Date(review.createdAt).toLocaleDateString('fr-FR')}
              </p>
              {review.hostReply && (
                <div className="mt-4 ml-4 pl-4 border-l-2 border-primary/30">
                  <p className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                    <Reply className="w-4 h-4 text-primary" /> Réponse de l'établissement
                  </p>
                  <p className="text-sm text-gray-600 mt-1">{review.hostReply}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {user ? (
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Laisser un avis</h3>
          <div className="flex items-center space-x-1 mb-4">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
              >
                <Star
                  className={`w-6 h-6 ${
                    value <= rating ? 'text-secondary fill-secondary' : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Décrivez votre séjour..."
            className="input mb-4"
          />
          {formError && <p className="text-sm text-accent mb-4">{formError}</p>}
          {success && <p className="text-sm text-green-600 mb-4">Merci pour votre avis !</p>}
          <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
            {submitting ? 'Envoi...' : 'Envoyer mon avis'}
          </button>
        </form>
      ) : (
        <p className="text-gray-500">
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Connectez-vous
          </Link>{' '}
          pour laisser un avis.
        </p>
      )}
    </div>
  )
}

export default PropertyReviews
