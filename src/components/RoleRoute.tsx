import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, AccountType } from '../context/AuthContext'

interface RoleRouteProps {
  roles: AccountType[]
  children: ReactNode
}

// Comme ProtectedRoute, mais exige en plus que le compte connecté ait l'un
// des rôles autorisés (host, admin...).
const RoleRoute = ({ roles, children }: RoleRouteProps) => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (!roles.includes(user.accountType)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

export default RoleRoute
