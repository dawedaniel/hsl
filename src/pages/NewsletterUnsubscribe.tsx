import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MailX, CheckCircle2, Loader2 } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'

type Status = 'idle' | 'loading' | 'done' | 'error'

// Page ouverte depuis le lien « Se désinscrire » d'un email de newsletter.
// La désinscription demande un clic de confirmation : les antivirus des
// messageries ouvrent les liens automatiquement, ils ne doivent pas désinscrire.
const NewsletterUnsubscribe = () => {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState<Status>(token ? 'idle' : 'error')
  const [error, setError] = useState(token ? '' : 'Lien de désinscription invalide.')

  const confirm = async () => {
    setStatus('loading')
    try {
      await apiFetch('/newsletter/unsubscribe', { method: 'POST', body: { token } })
      setStatus('done')
    } catch (err) {
      setStatus('error')
      setError(err instanceof ApiError ? err.message : 'La désinscription a échoué. Réessayez plus tard.')
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 bg-surface">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
        {status === 'done' ? (
          <>
            <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Vous êtes désinscrit(e)</h1>
            <p className="text-gray-600 mb-6">Vous ne recevrez plus notre newsletter. Vous pouvez vous réinscrire à tout moment depuis le bas de chaque page.</p>
            <Link to="/" className="btn-primary inline-block px-6">
              Retour à l'accueil
            </Link>
          </>
        ) : (
          <>
            <MailX className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Se désinscrire de la newsletter</h1>
            {status === 'error' ? (
              <p className="text-accent mb-6">{error}</p>
            ) : (
              <p className="text-gray-600 mb-6">Vous ne recevrez plus nos offres et nouveautés par email.</p>
            )}
            {token && status !== 'error' && (
              <button
                type="button"
                onClick={confirm}
                disabled={status === 'loading'}
                className="btn-primary inline-flex items-center justify-center gap-2 px-6 disabled:opacity-70"
              >
                {status === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirmer la désinscription
              </button>
            )}
            {status === 'error' && (
              <Link to="/" className="text-primary font-medium hover:underline">
                Retour à l'accueil
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default NewsletterUnsubscribe
