import { ReactNode, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiFetch } from '../lib/api'

// Accès à l'extranet : comptes hôte/admin, ou membres d'équipe ajoutés par
// un propriétaire (vérifié auprès du serveur via /host/access).
const HostRoute = ({ children }: { children: ReactNode }) => {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [teamAccess, setTeamAccess] = useState<boolean | null>(null)

  const isOwner = user?.accountType === 'host' || user?.accountType === 'admin'

  useEffect(() => {
    if (!user || isOwner) return
    apiFetch('/host/access', { auth: true })
      .then(() => setTeamAccess(true))
      .catch(() => setTeamAccess(false))
  }, [user, isOwner])

  if (loading || (user && !isOwner && teamAccess === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (!isOwner && !teamAccess) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

export default HostRoute
