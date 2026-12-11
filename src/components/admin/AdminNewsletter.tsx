import { useEffect, useMemo, useState } from 'react'
import { Download, Mail, Search, Trash2, UserMinus } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDateTime } from '../../lib/format'

interface Subscriber {
  id: string
  email: string
  language: string
  createdAt: string
  unsubscribeUrl: string
}

interface NewsletterResponse {
  count: number
  unsubscribedCount: number
  subscribers: Subscriber[]
}

// Une cellule CSV : entre guillemets, guillemets internes doublés. Les valeurs
// qui commencent par = + - @ sont préfixées d'une apostrophe pour qu'Excel ne
// les interprète pas comme des formules.
const csvCell = (value: string) => {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

// Onglet « Newsletter » de l'administration : liste des inscrits actifs,
// recherche, export CSV (avec le lien de désinscription de chacun) et suppression.
const AdminNewsletter = () => {
  const [data, setData] = useState<NewsletterResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const load = () =>
    apiFetch<NewsletterResponse>('/admin/newsletter', { auth: true })
      .then((d) => {
        setData(d)
        setError(null)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Chargement impossible.'))

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!data) return []
    return q ? data.subscribers.filter((s) => s.email.includes(q)) : data.subscribers
  }, [data, search])

  const exportCsv = () => {
    if (!data) return
    const header = ['email', 'langue', 'date_inscription', 'lien_desinscription']
    const rows = data.subscribers.map((s) => [s.email, s.language, s.createdAt, s.unsubscribeUrl])
    // BOM UTF-8 + séparateur « ; » : s'ouvre correctement dans Excel en français.
    const csv = '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `newsletter-inscrits-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const remove = async (s: Subscriber) => {
    if (!window.confirm(`Supprimer définitivement ${s.email} de la newsletter ?`)) return
    try {
      await apiFetch(`/admin/newsletter/${s.id}`, { method: 'DELETE', auth: true })
      load()
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Suppression impossible.')
    }
  }

  if (error) {
    return <div className="bg-white rounded-2xl shadow-lg p-6 text-accent">{error}</div>
  }

  if (!data) {
    return <div className="bg-white rounded-2xl shadow-lg p-6 text-gray-500">Chargement…</div>
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <Mail className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Inscrits actifs</p>
            <p className="text-2xl font-bold text-gray-900">{data.count}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow-lg p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
            <UserMinus className="w-6 h-6 text-gray-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Désinscrits</p>
            <p className="text-2xl font-bold text-gray-900">{data.unsubscribedCount}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un email…"
              aria-label="Rechercher un email"
              className="input !pl-9 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={data.count === 0}
            className="btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 text-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Exporter en CSV
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Le fichier CSV contient, pour chaque inscrit, son lien personnel de désinscription : ajoutez-le dans chaque email envoyé.
        </p>

        {data.count === 0 ? (
          <p className="py-8 text-center text-gray-500">Aucun inscrit pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Langue</th>
                  <th className="py-3 pr-4">Inscrit le</th>
                  <th className="py-3 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 pr-4 font-medium text-gray-900">{s.email}</td>
                    <td className="py-3 pr-4 text-gray-600 uppercase">{s.language}</td>
                    <td className="py-3 pr-4 text-gray-600">{formatDateTime(s.createdAt)}</td>
                    <td className="py-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => remove(s)}
                        aria-label={`Supprimer ${s.email}`}
                        className="p-2 text-gray-400 hover:text-accent transition-colors duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-gray-500">
                      Aucun email ne correspond à « {search} ».
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminNewsletter
