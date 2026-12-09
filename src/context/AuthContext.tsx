import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { apiFetch, ApiError, getToken, setToken, clearToken } from '../lib/api'

export type AccountType = 'traveler' | 'host' | 'admin' | 'partner'
// Rôle choisissable librement à l'inscription publique (jamais 'admin').
export type PublicAccountType = 'traveler' | 'host' | 'partner'

export type PartnerType = 'agence_immobiliere' | 'hotel_residence' | 'transport' | 'agence_voyage' | 'assurance' | 'autre'

export interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  accountType: AccountType
  avatar?: string | null
  rating?: number
  reviewCount?: number
  isSuperhost?: boolean
  isVerified?: boolean
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  password: string
  accountType: PublicAccountType
  companyName?: string
  partnerType?: PartnerType
}

interface AuthResult {
  success: boolean
  error?: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthResult>
  loginWithGoogle: (accessToken: string) => Promise<AuthResult>
  loginWithFacebook: (accessToken: string) => Promise<AuthResult>
  register: (input: RegisterInput) => Promise<AuthResult>
  logout: () => void
  // Active le compte hôte d'un voyageur déjà inscrit (inscription d'un établissement).
  becomeHost: () => Promise<AuthResult>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Au chargement : si un token est présent, on vérifie qu'il est toujours
  // valide auprès du serveur avant de considérer l'utilisateur connecté.
  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }

    apiFetch<{ user: User }>('/auth/me', { auth: true })
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const data = await apiFetch<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Connexion impossible.'
      return { success: false, error: message }
    }
  }

  // Connexion sociale : le jeton d'accès a déjà été obtenu auprès de
  // Google/Facebook (voir lib/socialAuth.ts) ; le backend le revérifie et
  // crée ou retrouve le compte correspondant avant de renvoyer un jeton
  // HomeSweetLoc classique.
  const loginWithGoogle = async (accessToken: string): Promise<AuthResult> => {
    try {
      const data = await apiFetch<{ user: User; token: string }>('/auth/google', {
        method: 'POST',
        body: { accessToken },
      })
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Connexion Google impossible.'
      return { success: false, error: message }
    }
  }

  const loginWithFacebook = async (accessToken: string): Promise<AuthResult> => {
    try {
      const data = await apiFetch<{ user: User; token: string }>('/auth/facebook', {
        method: 'POST',
        body: { accessToken },
      })
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Connexion Facebook impossible.'
      return { success: false, error: message }
    }
  }

  const register = async (input: RegisterInput): Promise<AuthResult> => {
    try {
      const data = await apiFetch<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: input,
      })
      setToken(data.token)
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Inscription impossible.'
      return { success: false, error: message }
    }
  }

  const becomeHost = async (): Promise<AuthResult> => {
    try {
      const data = await apiFetch<{ user: User }>('/auth/become-host', { method: 'POST', auth: true })
      setUser(data.user)
      return { success: true }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Impossible d'activer le compte hôte."
      return { success: false, error: message }
    }
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, loginWithGoogle, loginWithFacebook, register, logout, becomeHost }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider')
  return ctx
}
