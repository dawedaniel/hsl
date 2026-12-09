import { useEffect, useState, FormEvent, ChangeEvent } from 'react'
import { motion } from 'framer-motion'
import { Briefcase, Clock, CheckCircle2, XCircle, AlertCircle, Save } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { PartnerType } from '../context/AuthContext'
import TravelOffersManager from '../components/TravelOffersManager'
import SupportChat from '../components/SupportChat'

interface PartnerProfile {
  id: string
  companyName: string
  partnerType: PartnerType
  description: string | null
  phone: string | null
  website: string | null
  logoUrl: string | null
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

interface ProfileFormState {
  companyName: string
  partnerType: PartnerType
  description: string
  phone: string
  website: string
  logoUrl: string
}

const emptyForm: ProfileFormState = {
  companyName: '',
  partnerType: 'autre',
  description: '',
  phone: '',
  website: '',
  logoUrl: '',
}

const toFormState = (profile: PartnerProfile): ProfileFormState => ({
  companyName: profile.companyName,
  partnerType: profile.partnerType,
  description: profile.description || '',
  phone: profile.phone || '',
  website: profile.website || '',
  logoUrl: profile.logoUrl || '',
})

const partnerTypeLabels: Record<PartnerType, string> = {
  agence_immobiliere: 'Agence immobilière',
  hotel_residence: 'Hôtel / résidence',
  transport: 'Entreprise de transport',
  agence_voyage: 'Agence de voyage',
  assurance: "Partenaire d'assurance",
  autre: 'Autre',
}

const statusMeta: Record<PartnerProfile['status'], { label: string; className: string; icon: typeof Clock }> = {
  pending: { label: 'En attente de validation', className: 'bg-secondary/10 text-secondary', icon: Clock },
  approved: { label: 'Partenariat validé', className: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  rejected: { label: 'Candidature refusée', className: 'bg-accent/10 text-accent', icon: XCircle },
}

const PartnerDashboard = () => {
  const [profile, setProfile] = useState<PartnerProfile | null>(null)
  const [form, setForm] = useState<ProfileFormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<{ profile: PartnerProfile | null }>('/partners/me', { auth: true })
      .then((data) => {
        if (data.profile) {
          setProfile(data.profile)
          setForm(toFormState(data.profile))
        }
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Impossible de charger votre profil.'))
      .finally(() => setLoading(false))
  }, [])

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!form.companyName.trim()) {
      setError("Le nom de l'entreprise est requis.")
      return
    }

    setSaving(true)
    try {
      const data = await apiFetch<{ profile: PartnerProfile }>('/partners/me', {
        method: 'PUT',
        auth: true,
        body: {
          companyName: form.companyName,
          partnerType: form.partnerType,
          description: form.description || null,
          phone: form.phone || null,
          website: form.website || null,
          logoUrl: form.logoUrl || null,
        },
      })
      setProfile(data.profile)
      setForm(toFormState(data.profile))
      setSuccess('Profil enregistré avec succès.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const status = profile?.status ?? 'pending'
  const StatusIcon = statusMeta[status].icon

  return (
    <div className="min-h-screen bg-surface py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-2 flex items-center gap-3"
        >
          <Briefcase className="w-8 h-8 text-primary" />
          Espace partenaire
        </motion.h1>
        <p className="text-gray-600 mb-8">
          Gérez le profil de votre entreprise visible par l'équipe HomeSweetLoc.
        </p>

        <div className={`flex items-center space-x-3 rounded-xl p-4 mb-8 ${statusMeta[status].className}`}>
          <StatusIcon className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">
            {statusMeta[status].label}
            {status === 'pending' && ' — un administrateur examinera votre dossier sous peu.'}
            {status === 'rejected' && ' — contactez notre équipe pour plus de détails.'}
          </p>
        </div>

        {error && (
          <div className="flex items-start space-x-2 bg-accent/10 text-accent rounded-xl p-4 mb-6">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="text-sm">{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-start space-x-2 bg-green-100 text-green-700 rounded-xl p-4 mb-6">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="text-sm">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="card p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nom de l'entreprise</label>
              <input
                type="text"
                name="companyName"
                required
                value={form.companyName}
                onChange={handleChange}
                className="input"
                placeholder="Ex. VoyagesCam"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Type d'activité</label>
              <select name="partnerType" value={form.partnerType} onChange={handleChange} className="input">
                {Object.entries(partnerTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              className="input"
              placeholder="Présentez votre entreprise et les services que vous proposez."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className="input"
                placeholder="+237 6XX XX XX XX"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Site web</label>
              <input
                type="url"
                name="website"
                value={form.website}
                onChange={handleChange}
                className="input"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">URL du logo</label>
            <input
              type="url"
              name="logoUrl"
              value={form.logoUrl}
              onChange={handleChange}
              className="input"
              placeholder="https://..."
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary flex items-center justify-center space-x-2">
            {saving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Enregistrer</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Offres voyage (vols, voitures, taxis, activités) : réservé aux
          partenaires validés ; sinon le serveur renvoie un message explicite. */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-8">
        <TravelOffersManager />
        <SupportChat title="Contacter l'assistance partenaires" />
      </div>
    </div>
  )
}

export default PartnerDashboard
