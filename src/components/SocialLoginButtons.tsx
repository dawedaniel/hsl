import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  isFacebookConfigured,
  isGoogleConfigured,
  signInWithFacebook,
  signInWithGoogle,
} from '../lib/socialAuth'

interface SocialLoginButtonsProps {
  redirectTo: string
  /** Texte affiché dans les boutons : "Continuer avec" ou "S'inscrire avec" */
  actionLabel?: string
}

// Boutons "Continuer avec Google / Facebook", partagés entre la page de
// connexion et la page d'inscription. Chaque bouton déclenche la vraie
// fenêtre de connexion du fournisseur (via lib/socialAuth.ts) puis envoie
// le jeton obtenu au backend pour créer ou retrouver le compte.
//
// Si l'application Google/Facebook n'a pas été configurée (variables
// VITE_GOOGLE_CLIENT_ID / VITE_FACEBOOK_APP_ID absentes de .env), le bouton
// reste visible mais désactivé, avec une explication claire plutôt qu'un
// échec silencieux.
const SocialLoginButtons = ({ redirectTo, actionLabel = 'Continuer avec' }: SocialLoginButtonsProps) => {
  const navigate = useNavigate()
  const { loginWithGoogle, loginWithFacebook } = useAuth()
  const [pending, setPending] = useState<'google' | 'facebook' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleGoogle = async () => {
    setError(null)
    setPending('google')
    try {
      const accessToken = await signInWithGoogle()
      const result = await loginWithGoogle(accessToken)
      if (result.success) {
        navigate(redirectTo)
      } else {
        setError(result.error ?? 'Connexion Google impossible.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion Google impossible.')
    } finally {
      setPending(null)
    }
  }

  const handleFacebook = async () => {
    setError(null)
    setPending('facebook')
    try {
      const accessToken = await signInWithFacebook()
      const result = await loginWithFacebook(accessToken)
      if (result.success) {
        navigate(redirectTo)
      } else {
        setError(result.error ?? 'Connexion Facebook impossible.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion Facebook impossible.')
    } finally {
      setPending(null)
    }
  }

  const googleReady = isGoogleConfigured()
  const facebookReady = isFacebookConfigured()

  return (
    <div>
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-3 text-gray-500">ou</span>
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-2 bg-accent/10 text-accent rounded-xl p-3 mb-4 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleGoogle}
          disabled={pending !== null || !googleReady}
          title={googleReady ? undefined : 'Connexion Google non configurée (VITE_GOOGLE_CLIENT_ID manquant).'}
          className="flex items-center justify-center space-x-2 border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-700 hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending === 'google' ? (
            <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.92l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.1A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.29A7.2 7.2 0 0 1 4.93 12c0-.8.14-1.57.37-2.29v-3.1H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.39l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.3 6.61l4 3.1C6.24 6.88 8.88 4.77 12 4.77z"
              />
            </svg>
          )}
          <span>{actionLabel} Google</span>
        </button>

        <button
          type="button"
          onClick={handleFacebook}
          disabled={pending !== null || !facebookReady}
          title={facebookReady ? undefined : 'Connexion Facebook non configurée (VITE_FACEBOOK_APP_ID manquant).'}
          className="flex items-center justify-center space-x-2 border border-gray-200 rounded-xl py-3 px-4 font-medium text-gray-700 hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending === 'facebook' ? (
            <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#1877F2"
                d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
              />
            </svg>
          )}
          <span>{actionLabel} Facebook</span>
        </button>
      </div>

      {(!googleReady || !facebookReady) && (
        <p className="text-xs text-gray-400 mt-3 text-center">
          {!googleReady && !facebookReady
            ? 'Connexion Google et Facebook : configuration requise par le propriétaire du site (voir .env.example).'
            : !googleReady
              ? 'Connexion Google : configuration requise par le propriétaire du site (voir .env.example).'
              : 'Connexion Facebook : configuration requise par le propriétaire du site (voir .env.example).'}
        </p>
      )}
    </div>
  )
}

export default SocialLoginButtons
