// Connexion avec Google / Facebook, côté client.
//
// Principe : on charge le SDK officiel du fournisseur depuis son CDN
// (aucune donnée ne transite par nos serveurs à cette étape), on déclenche
// sa fenêtre de connexion, et on récupère un jeton d'accès. Ce jeton est
// ensuite envoyé à notre backend (POST /auth/google ou /auth/facebook), qui
// le revérifie auprès du fournisseur avant de créer/retrouver le compte et
// de renvoyer un jeton HomeSweetLoc classique — exactement comme pour une
// connexion par email/mot de passe.
//
// Les identifiants d'application (VITE_GOOGLE_CLIENT_ID, VITE_FACEBOOK_APP_ID)
// doivent être configurés dans .env pour que ces boutons fonctionnent
// réellement (voir .env.example et server/README.md).

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: { access_token?: string; error?: string }) => void
          }) => { requestAccessToken: () => void }
        }
      }
    }
    FB?: {
      init: (config: { appId: string; cookie: boolean; xfbml: boolean; version: string }) => void
      login: (
        callback: (response: { authResponse?: { accessToken: string } }) => void,
        options: { scope: string; return_scopes?: boolean }
      ) => void
    }
    fbAsyncInit?: () => void
  }
}

export const isGoogleConfigured = (): boolean => Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)
export const isFacebookConfigured = (): boolean => Boolean(import.meta.env.VITE_FACEBOOK_APP_ID)

let googleScriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (googleScriptPromise) return googleScriptPromise

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Impossible de charger Google Identity Services.'))
    document.head.appendChild(script)
  })

  return googleScriptPromise
}

// Déclenche la fenêtre de connexion Google et résout avec un jeton d'accès
// OAuth2 (à transmettre tel quel au backend, qui le revérifiera).
export async function signInWithGoogle(): Promise<string> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  if (!clientId) {
    throw new Error('La connexion Google n\'est pas configurée (VITE_GOOGLE_CLIENT_ID manquant).')
  }

  await loadGoogleScript()

  return new Promise((resolve, reject) => {
    if (!window.google) {
      reject(new Error('Google Identity Services indisponible.'))
      return
    }
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error('La connexion Google a échoué ou a été annulée.'))
        } else {
          resolve(response.access_token)
        }
      },
    })
    client.requestAccessToken()
  })
}

let facebookSdkPromise: Promise<void> | null = null

function loadFacebookSdk(appId: string): Promise<void> {
  if (window.FB) return Promise.resolve()
  if (facebookSdkPromise) return facebookSdkPromise

  facebookSdkPromise = new Promise((resolve) => {
    window.fbAsyncInit = () => {
      window.FB?.init({ appId, cookie: true, xfbml: false, version: 'v19.0' })
      resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://connect.facebook.net/fr_FR/sdk.js'
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  })

  return facebookSdkPromise
}

// Déclenche la fenêtre de connexion Facebook et résout avec un jeton
// d'accès (à transmettre tel quel au backend, qui le revérifiera).
export async function signInWithFacebook(): Promise<string> {
  const appId = import.meta.env.VITE_FACEBOOK_APP_ID
  if (!appId) {
    throw new Error('La connexion Facebook n\'est pas configurée (VITE_FACEBOOK_APP_ID manquant).')
  }

  await loadFacebookSdk(appId)

  return new Promise((resolve, reject) => {
    if (!window.FB) {
      reject(new Error('Le SDK Facebook est indisponible.'))
      return
    }
    window.FB.login(
      (response) => {
        if (response.authResponse?.accessToken) {
          resolve(response.authResponse.accessToken)
        } else {
          reject(new Error('La connexion Facebook a échoué ou a été annulée.'))
        }
      },
      { scope: 'email', return_scopes: true }
    )
  })
}
