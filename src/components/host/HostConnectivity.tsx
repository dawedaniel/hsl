import { useEffect, useState } from 'react'
import { Link2, KeyRound, Copy, RefreshCw, Trash2, Smartphone } from 'lucide-react'
import { apiFetch, ApiError } from '../../lib/api'
import { formatDateTime } from '../../lib/format'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api'
// Base du serveur (sans le suffixe /api) pour construire les liens iCal.
const SERVER_ORIGIN = API_URL.replace(/\/api\/?$/, '')

interface PropertyOption {
  id: string
  title: string
  permissions?: string[]
}

interface IcalInfo {
  exportPath: string
  importUrl: string
  lastSync: string | null
}

interface ApiKey {
  id: string
  label: string
  prefix: string
  createdAt: string
  lastUsedAt: string | null
}

const copy = (text: string) => navigator.clipboard?.writeText(text).catch(() => undefined)

// Connectivité : synchronisation du calendrier (iCal) avec d'autres sites
// et clés d'API pour connecter un channel manager.
const HostConnectivity = ({ properties, isOwner }: { properties: PropertyOption[]; isOwner: boolean }) => {
  const eligible = properties.filter((p) => !p.permissions || p.permissions.includes('rates'))
  const [propertyId, setPropertyId] = useState('')
  const [ical, setIcal] = useState<IcalInfo | null>(null)
  const [importUrl, setImportUrl] = useState('')
  const [icalMessage, setIcalMessage] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  const [keys, setKeys] = useState<ApiKey[]>([])
  const [newKeyLabel, setNewKeyLabel] = useState('')
  const [revealedKey, setRevealedKey] = useState<string | null>(null)

  useEffect(() => {
    if (!propertyId && eligible[0]) setPropertyId(eligible[0].id)
  }, [eligible, propertyId])

  useEffect(() => {
    if (!propertyId) return
    setIcalMessage(null)
    apiFetch<IcalInfo>(`/host/properties/${propertyId}/ical`, { auth: true })
      .then((d) => {
        setIcal(d)
        setImportUrl(d.importUrl)
      })
      .catch(() => setIcal(null))
  }, [propertyId])

  useEffect(() => {
    if (!isOwner) return
    apiFetch<{ keys: ApiKey[] }>('/host/api-keys', { auth: true })
      .then((d) => setKeys(d.keys))
      .catch(() => setKeys([]))
  }, [isOwner])

  const saveAndSync = async () => {
    setIcalMessage(null)
    setSyncing(true)
    try {
      await apiFetch(`/host/properties/${propertyId}/ical`, { method: 'PUT', auth: true, body: { importUrl } })
      if (importUrl.trim()) {
        const d = await apiFetch<{ imported: number }>(`/host/properties/${propertyId}/ical/sync`, { method: 'POST', auth: true })
        setIcalMessage(`Synchronisation réussie : ${d.imported} période${d.imported > 1 ? 's' : ''} importée${d.imported > 1 ? 's' : ''}.`)
        setIcal((prev) => (prev ? { ...prev, importUrl, lastSync: new Date().toISOString() } : prev))
      } else {
        setIcalMessage('Lien d’import supprimé.')
      }
    } catch (err) {
      setIcalMessage(err instanceof ApiError ? err.message : 'Synchronisation impossible.')
    } finally {
      setSyncing(false)
    }
  }

  const createKey = async () => {
    try {
      const d = await apiFetch<{ key: string; id: string; label: string }>('/host/api-keys', {
        method: 'POST',
        auth: true,
        body: { label: newKeyLabel },
      })
      setRevealedKey(d.key)
      setNewKeyLabel('')
      setKeys((prev) => [{ id: d.id, label: d.label, prefix: d.key.slice(0, 10), createdAt: new Date().toISOString(), lastUsedAt: null }, ...prev])
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Création impossible.')
    }
  }

  const revokeKey = async (key: ApiKey) => {
    if (!window.confirm(`Révoquer la clé « ${key.label} » ? Le channel manager qui l'utilise sera déconnecté.`)) return
    await apiFetch(`/host/api-keys/${key.id}`, { method: 'DELETE', auth: true }).catch(() => undefined)
    setKeys((prev) => prev.filter((k) => k.id !== key.id))
  }

  const exportUrl = ical ? `${SERVER_ORIGIN}${ical.exportPath}` : ''

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2"><Link2 className="w-5 h-5 text-primary" /> Synchronisation du calendrier (iCal)</h2>
        <p className="text-sm text-gray-500 mb-4">Évitez les doubles réservations en synchronisant vos disponibilités avec les autres sites où votre établissement est publié.</p>
        {eligible.length === 0 ? (
          <p className="text-gray-600">Aucun établissement disponible.</p>
        ) : (
          <>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="input mb-4">
              {eligible.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <label className="block text-sm font-medium text-gray-700 mb-1">Exporter (à coller dans l'autre site)</label>
            <div className="flex gap-2 mb-4">
              <input readOnly value={exportUrl} className="input font-mono text-xs" />
              <button onClick={() => copy(exportUrl)} className="btn-secondary flex items-center gap-1 whitespace-nowrap"><Copy className="w-4 h-4" /> Copier</button>
            </div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Importer (lien iCal fourni par l'autre site)</label>
            <div className="flex gap-2">
              <input value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="https://…/calendar.ics" className="input" />
              <button onClick={saveAndSync} disabled={syncing} className="btn-primary flex items-center gap-1 whitespace-nowrap disabled:opacity-60">
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} /> Synchroniser
              </button>
            </div>
            {ical?.lastSync && <p className="text-xs text-gray-500 mt-2">Dernière synchronisation : {formatDateTime(ical.lastSync)}</p>}
            {icalMessage && <p className="text-sm text-gray-700 mt-2">{icalMessage}</p>}
          </>
        )}
      </div>

      {isOwner && (
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2"><KeyRound className="w-5 h-5 text-primary" /> API channel manager</h2>
          <p className="text-sm text-gray-500 mb-4">
            Connectez votre channel manager via notre API : envoyez la clé dans l'en-tête <code className="bg-gray-100 px-1 rounded">X-API-Key</code>.
          </p>
          <div className="bg-gray-50 rounded-xl p-4 text-xs font-mono text-gray-700 mb-4 space-y-1 overflow-x-auto">
            <p>GET    {API_URL}/channel/properties</p>
            <p>GET    {API_URL}/channel/properties/:id/availability?from=AAAA-MM-JJ&amp;to=AAAA-MM-JJ</p>
            <p>PUT    {API_URL}/channel/properties/:id/rates {'{ "price": 50000 }'}</p>
            <p>POST   {API_URL}/channel/properties/:id/blocked-dates {'{ "startDate", "endDate" }'}</p>
            <p>DELETE {API_URL}/channel/properties/:id/blocked-dates/:blockedId</p>
            <p>GET    {API_URL}/channel/bookings</p>
          </div>
          <div className="flex gap-2 mb-4">
            <input value={newKeyLabel} onChange={(e) => setNewKeyLabel(e.target.value)} placeholder="Nom de la clé (ex. mon channel manager)" className="input" />
            <button onClick={createKey} className="btn-primary whitespace-nowrap">Générer une clé</button>
          </div>
          {revealedKey && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-yellow-800 font-medium mb-2">Copiez cette clé maintenant : elle ne sera plus affichée.</p>
              <div className="flex gap-2">
                <input readOnly value={revealedKey} className="input font-mono text-xs" />
                <button onClick={() => copy(revealedKey)} className="btn-secondary flex items-center gap-1"><Copy className="w-4 h-4" /></button>
              </div>
            </div>
          )}
          {keys.length > 0 && (
            <div className="space-y-2">
              {keys.map((k) => (
                <div key={k.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">{k.label}</p>
                    <p className="text-xs text-gray-500 font-mono">
                      {k.prefix}… · créée le {formatDateTime(k.createdAt)} · {k.lastUsedAt ? `utilisée le ${formatDateTime(k.lastUsedAt)}` : 'jamais utilisée'}
                    </p>
                  </div>
                  <button onClick={() => revokeKey(k)} className="p-2 text-gray-400 hover:text-accent" aria-label="Révoquer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-lg p-6 flex items-start gap-4">
        <Smartphone className="w-8 h-8 text-primary flex-shrink-0" />
        <div>
          <h2 className="text-lg font-bold text-gray-900">Sur mobile</h2>
          <p className="text-sm text-gray-600">
            L'extranet est utilisable depuis le navigateur de votre téléphone : réservations, messages et calendrier restent accessibles partout.
          </p>
        </div>
      </div>
    </div>
  )
}

export default HostConnectivity
