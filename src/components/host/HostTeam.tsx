import { useEffect, useState, FormEvent } from 'react'
import { UsersRound, Trash2, UserPlus } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'

export const PERMISSION_LABELS: Record<string, { label: string; description: string }> = {
  bookings: { label: 'Réservations', description: 'Voir, confirmer et refuser les réservations ; statistiques' },
  rates: { label: 'Tarifs et disponibilités', description: 'Prix, calendrier, synchronisation, modification en masse' },
  property: { label: "Détails de l'établissement", description: 'Description, photos, équipements, règlement' },
  promotions: { label: 'Promotions', description: 'Créer et gérer les offres et remises' },
  notifications: { label: 'Messages et notifications', description: 'Messagerie voyageurs et réponses aux avis' },
}

interface TeamMember {
  id: string
  name: string
  email: string
  permissions: string[]
}

// Droits d'accès par rôle : le propriétaire invite des collaborateurs (qui
// doivent avoir un compte) et choisit précisément ce qu'ils peuvent gérer.
// Les finances, l'équipe et les clés d'API restent réservées au propriétaire.
const HostTeam = () => {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [permissions, setPermissions] = useState<string[]>(['bookings'])
  const [error, setError] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    apiFetch<{ members: TeamMember[] }>('/host/team', { auth: true })
      .then((d) => setMembers(d.members))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const toggle = (list: string[], perm: string) => (list.includes(perm) ? list.filter((p) => p !== perm) : [...list, perm])

  const invite = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await apiFetch('/host/team', { method: 'POST', auth: true, body: { email, permissions } })
      setEmail('')
      load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Ajout impossible.')
    }
  }

  const updateMember = async (member: TeamMember, perm: string) => {
    const next = toggle(member.permissions, perm)
    if (next.length === 0) return
    try {
      await apiFetch(`/host/team/${member.id}`, { method: 'PATCH', auth: true, body: { permissions: next } })
      setMembers((prev) => prev.map((m) => (m.id === member.id ? { ...m, permissions: next } : m)))
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Mise à jour impossible.')
    }
  }

  const remove = async (member: TeamMember) => {
    if (!window.confirm(`Retirer ${member.name} de l'équipe ?`)) return
    await apiFetch(`/host/team/${member.id}`, { method: 'DELETE', auth: true }).catch(() => undefined)
    setMembers((prev) => prev.filter((m) => m.id !== member.id))
  }

  return (
    <div className="space-y-6">
      <form onSubmit={invite} className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2"><UserPlus className="w-5 h-5 text-primary" /> Ajouter un collaborateur</h2>
        <p className="text-sm text-gray-500 mb-4">
          La personne doit déjà avoir un compte HomeSweetLoc. Elle accédera à l'extranet avec uniquement les droits cochés.
        </p>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemple.com" className="input mb-4" required />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {Object.entries(PERMISSION_LABELS).map(([key, meta]) => (
            <label key={key} className="flex items-start gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer">
              <input type="checkbox" checked={permissions.includes(key)} onChange={() => setPermissions(toggle(permissions, key))} className="mt-1 accent-primary" />
              <span>
                <span className="block font-medium text-gray-900">{meta.label}</span>
                <span className="block text-xs text-gray-500">{meta.description}</span>
              </span>
            </label>
          ))}
        </div>
        {error && <p className="text-sm text-accent mb-3">{error}</p>}
        <button type="submit" disabled={permissions.length === 0} className="btn-primary disabled:opacity-50">Ajouter à l'équipe</button>
      </form>

      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><UsersRound className="w-5 h-5 text-primary" /> Équipe ({members.length})</h2>
        {loading ? (
          <p className="text-gray-500">Chargement…</p>
        ) : members.length === 0 ? (
          <p className="text-gray-600">Vous gérez seul vos établissements pour le moment.</p>
        ) : (
          <div className="space-y-4">
            {members.map((m) => (
              <div key={m.id} className="p-4 border border-gray-200 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-semibold text-gray-900">{m.name}</p>
                    <p className="text-sm text-gray-500">{m.email}</p>
                  </div>
                  <button onClick={() => remove(m)} className="p-2 text-gray-400 hover:text-accent" aria-label="Retirer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(PERMISSION_LABELS).map(([key, meta]) => (
                    <button
                      key={key}
                      onClick={() => updateMember(m, key)}
                      className={`text-xs px-3 py-1.5 rounded-full border ${
                        m.permissions.includes(key) ? 'bg-primary text-white border-primary' : 'bg-white text-gray-500 border-gray-200'
                      }`}
                    >
                      {meta.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default HostTeam
