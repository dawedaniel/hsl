import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react'
import { apiFetch, ApiError } from '../lib/api'
import { PAYMENT_METHOD_LABELS } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { AMENITY_OPTIONS } from '../components/SearchBar'

// Inscription guidée d'un établissement, en étapes. Le brouillon est
// conservé dans le navigateur pour pouvoir reprendre plus tard.
const DRAFT_KEY = 'hsl_onboarding_draft'

const PROPERTY_TYPES = [
  { value: 'apartment', label: 'Appartement' },
  { value: 'house', label: 'Maison' },
  { value: 'villa', label: 'Villa' },
  { value: 'studio', label: 'Studio' },
  { value: 'chalet', label: 'Chalet' },
  { value: 'hotel', label: 'Hôtel' },
  { value: 'guesthouse', label: "Maison d'hôtes" },
]

const COMMON_RULES = ['Non-fumeur', 'Pas de fête', 'Animaux non admis', 'Arrivée à partir de 14h', 'Départ avant 11h', 'Calme après 22h']
const LANGUAGES = ['Français', 'Anglais', 'Espagnol', 'Allemand', 'Arabe', 'Portugais', 'Pidgin', 'Duala', 'Ewondo']

interface Draft {
  type: string
  title: string
  location: string
  latitude: string
  longitude: string
  amenities: string[]
  extraAmenities: string
  rules: string[]
  extraRules: string
  languages: string[]
  bio: string
  description: string
  images: string
  paymentMethods: string[]
  price: string
  guests: string
  bedrooms: string
  beds: string
  bathrooms: string
  rentalType: string
  instantBook: boolean
  freeCancellation: boolean
  nonRefundableDiscount: string
  loyaltyEligible: boolean
  icalImportUrl: string
}

const emptyDraft: Draft = {
  type: 'apartment',
  title: '',
  location: '',
  latitude: '',
  longitude: '',
  amenities: [],
  extraAmenities: '',
  rules: [],
  extraRules: '',
  languages: ['Français'],
  bio: '',
  description: '',
  images: '',
  paymentMethods: ['mtn_momo', 'orange_money', 'card'],
  price: '',
  guests: '2',
  bedrooms: '1',
  beds: '1',
  bathrooms: '1',
  rentalType: 'both',
  instantBook: true,
  freeCancellation: true,
  nonRefundableDiscount: '0',
  loyaltyEligible: false,
  icalImportUrl: '',
}

const STEPS = [
  'Compte partenaire',
  "Type d'établissement",
  'Nom et adresse',
  'Équipements',
  'Règlement intérieur',
  'Langues parlées',
  "Profil d'hôte",
  'Photos',
  'Moyens de paiement',
  'Tarifs',
  'Plans tarifaires',
  'Calendrier',
]

const splitList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)

const HostOnboarding = () => {
  const { user, becomeHost } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY)
      return raw ? { ...emptyDraft, ...JSON.parse(raw) } : emptyDraft
    } catch {
      return emptyDraft
    }
  })
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(false)

  useEffect(() => {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  }, [draft])

  const isHost = user?.accountType === 'host' || user?.accountType === 'admin'
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const toggleIn = (key: 'amenities' | 'rules' | 'languages' | 'paymentMethods', value: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(value) ? d[key].filter((x) => x !== value) : [...d[key], value] }))

  // Contrôle des champs obligatoires de chaque étape avant de continuer.
  const validate = (s: number): string | null => {
    if (s === 0 && !isHost) return "Activez d'abord votre compte hôte."
    if (s === 2 && (!draft.title.trim() || !draft.location.trim())) return "Le nom et l'adresse sont requis."
    if (s === 7 && !draft.description.trim()) return 'Ajoutez une description de votre établissement.'
    if (s === 7 && splitList(draft.images).length === 0) return 'Ajoutez au moins une photo (lien URL).'
    if (s === 8 && draft.paymentMethods.length === 0) return 'Choisissez au moins un moyen de paiement.'
    if (s === 9 && !(Number(draft.price) > 0)) return 'Indiquez un prix par nuit.'
    if (s === 9 && !(Number(draft.guests) > 0)) return 'Indiquez la capacité.'
    return null
  }

  const next = () => {
    const err = validate(step)
    setError(err)
    if (!err) setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const activateHost = async () => {
    setError(null)
    const result = await becomeHost()
    if (!result.success) setError(result.error ?? "Impossible d'activer le compte hôte.")
  }

  const submit = async () => {
    for (let s = 0; s < STEPS.length; s++) {
      const err = validate(s)
      if (err) {
        setStep(s)
        setError(err)
        return
      }
    }
    setError(null)
    setSubmitting(true)
    try {
      if (draft.bio.trim()) {
        await apiFetch('/host/profile', { method: 'PUT', auth: true, body: { bio: draft.bio } })
      }
      const created = await apiFetch<{ property: { id: string } }>('/host/properties', {
        method: 'POST',
        auth: true,
        body: {
          title: draft.title,
          description: draft.description,
          type: draft.type,
          location: draft.location,
          price: Number(draft.price),
          guests: Number(draft.guests),
          bedrooms: Number(draft.bedrooms),
          beds: Number(draft.beds),
          bathrooms: Number(draft.bathrooms),
          rentalType: draft.rentalType,
          images: splitList(draft.images),
          amenities: [...draft.amenities, ...splitList(draft.extraAmenities)],
          rules: [...draft.rules, ...splitList(draft.extraRules)],
          instantBook: draft.instantBook,
          freeCancellation: draft.freeCancellation,
          nonRefundableDiscount: Number(draft.nonRefundableDiscount) || 0,
          loyaltyEligible: draft.loyaltyEligible,
          languages: draft.languages,
          paymentMethods: draft.paymentMethods,
          latitude: draft.latitude === '' ? null : Number(draft.latitude),
          longitude: draft.longitude === '' ? null : Number(draft.longitude),
          icalImportUrl: draft.icalImportUrl,
        },
      })
      if (draft.icalImportUrl.trim()) {
        await apiFetch(`/host/properties/${created.property.id}/ical/sync`, { method: 'POST', auth: true }).catch(() => undefined)
      }
      window.localStorage.removeItem(DRAFT_KEY)
      setCreated(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Création impossible.')
    } finally {
      setSubmitting(false)
    }
  }

  const chip = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-sm border transition-colors ${active ? 'bg-primary text-white border-primary' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`

  if (created) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg p-10 max-w-lg text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Établissement enregistré !</h1>
          <p className="text-gray-600 mb-6">
            Votre annonce sera publiée après vérification par notre équipe. Vous pouvez dès maintenant compléter vos promotions, votre calendrier et votre équipe depuis l'extranet.
          </p>
          <button onClick={() => navigate('/host')} className="btn-primary">Aller à l'extranet</button>
        </div>
      </div>
    )
  }

  const renderStep = () => {
    switch (step) {
      case 0:
        return !user ? (
          <div className="space-y-4">
            <p className="text-gray-700">Pour inscrire un établissement, créez un compte partenaire (gratuit) ou connectez-vous.</p>
            <div className="flex gap-3">
              <Link to="/register" className="btn-primary">Créer un compte</Link>
              <Link to="/login" state={{ from: '/host/onboarding' }} className="btn-outline">Se connecter</Link>
            </div>
          </div>
        ) : isHost ? (
          <p className="text-gray-700 flex items-center gap-2"><Check className="w-5 h-5 text-green-600" /> Connecté en tant que {user.firstName} {user.lastName} — compte hôte actif.</p>
        ) : user.accountType === 'traveler' ? (
          <div className="space-y-4">
            <p className="text-gray-700">Vous êtes connecté avec un compte voyageur. Activez votre compte hôte pour inscrire un établissement (validation par notre équipe).</p>
            <button onClick={activateHost} className="btn-primary">Activer mon compte hôte</button>
          </div>
        ) : (
          <p className="text-gray-700">Ce type de compte ne peut pas publier d'hébergement. Utilisez un compte hôte.</p>
        )
      case 1:
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {PROPERTY_TYPES.map((t) => (
              <button key={t.value} type="button" onClick={() => set('type', t.value)} className={`p-4 rounded-xl border-2 text-left font-medium ${draft.type === t.value ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200'}`}>
                {t.label}
              </button>
            ))}
          </div>
        )
      case 2:
        return (
          <div className="space-y-4">
            <input value={draft.title} onChange={(e) => set('title', e.target.value)} placeholder="Nom de l'établissement" className="input" />
            <input value={draft.location} onChange={(e) => set('location', e.target.value)} placeholder="Adresse, ville, pays (ex. Bonapriso, Douala, Cameroun)" className="input" />
            <div className="grid grid-cols-2 gap-3">
              <input type="number" step="any" value={draft.latitude} onChange={(e) => set('latitude', e.target.value)} placeholder="Latitude (optionnel)" className="input" />
              <input type="number" step="any" value={draft.longitude} onChange={(e) => set('longitude', e.target.value)} placeholder="Longitude (optionnel)" className="input" />
            </div>
          </div>
        )
      case 3:
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((a) => (
                <button key={a} type="button" onClick={() => toggleIn('amenities', a)} className={chip(draft.amenities.includes(a))}>{a}</button>
              ))}
            </div>
            <input value={draft.extraAmenities} onChange={(e) => set('extraAmenities', e.target.value)} placeholder="Autres équipements, séparés par des virgules" className="input" />
          </div>
        )
      case 4:
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {COMMON_RULES.map((r) => (
                <button key={r} type="button" onClick={() => toggleIn('rules', r)} className={chip(draft.rules.includes(r))}>{r}</button>
              ))}
            </div>
            <input value={draft.extraRules} onChange={(e) => set('extraRules', e.target.value)} placeholder="Autres règles, séparées par des virgules" className="input" />
          </div>
        )
      case 5:
        return (
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button key={l} type="button" onClick={() => toggleIn('languages', l)} className={chip(draft.languages.includes(l))}>{l}</button>
            ))}
          </div>
        )
      case 6:
        return (
          <textarea value={draft.bio} onChange={(e) => set('bio', e.target.value)} rows={5} placeholder="Présentez-vous aux voyageurs : qui vous êtes, ce que vous aimez dans votre région, comment vous les accueillez…" className="input" />
        )
      case 7:
        return (
          <div className="space-y-4">
            <textarea value={draft.description} onChange={(e) => set('description', e.target.value)} rows={4} placeholder="Description de l'établissement" className="input" />
            <textarea value={draft.images} onChange={(e) => set('images', e.target.value)} rows={4} placeholder="Liens des photos (une URL par ligne) — la première sera la photo principale" className="input font-mono text-sm" />
            <div className="flex gap-2 overflow-x-auto">
              {splitList(draft.images).slice(0, 6).map((url) => (
                <img key={url} src={url} alt="" className="w-24 h-16 object-cover rounded-lg bg-gray-100 flex-shrink-0" />
              ))}
            </div>
          </div>
        )
      case 8:
        return (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">Les paiements en ligne sont sécurisés par HomeSweetLoc. Indiquez aussi les moyens acceptés sur place.</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                <button key={value} type="button" onClick={() => toggleIn('paymentMethods', value)} className={chip(draft.paymentMethods.includes(value))}>{label}</button>
              ))}
            </div>
          </div>
        )
      case 9:
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <label className="text-sm text-gray-700">Prix par nuit<input type="number" min={1} value={draft.price} onChange={(e) => set('price', e.target.value)} className="input mt-1" /></label>
            <label className="text-sm text-gray-700">Voyageurs max.<input type="number" min={1} value={draft.guests} onChange={(e) => set('guests', e.target.value)} className="input mt-1" /></label>
            <label className="text-sm text-gray-700">Chambres<input type="number" min={0} value={draft.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} className="input mt-1" /></label>
            <label className="text-sm text-gray-700">Lits<input type="number" min={1} value={draft.beds} onChange={(e) => set('beds', e.target.value)} className="input mt-1" /></label>
            <label className="text-sm text-gray-700">Salles de bain<input type="number" min={0} value={draft.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} className="input mt-1" /></label>
            <label className="text-sm text-gray-700">Durée de location
              <select value={draft.rentalType} onChange={(e) => set('rentalType', e.target.value)} className="input mt-1">
                <option value="both">Courte et longue durée</option>
                <option value="short_term">Courte durée</option>
                <option value="long_term">Longue durée</option>
              </select>
            </label>
          </div>
        )
      case 10:
        return (
          <div className="space-y-3">
            {[
              { key: 'instantBook' as const, title: 'Réservation instantanée', text: 'Les voyageurs réservent et paient sans attendre votre accord.' },
              { key: 'freeCancellation' as const, title: 'Tarif flexible avec annulation gratuite', text: "Annulation gratuite jusqu'à 24 h avant l'arrivée — très recherché par les voyageurs." },
              { key: 'loyaltyEligible' as const, title: 'Participer au HomeSweet Club', text: 'Remise de 10 à 15 % pour les membres, en échange de plus de visibilité.' },
            ].map((opt) => (
              <label key={opt.key} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl cursor-pointer">
                <input type="checkbox" checked={draft[opt.key]} onChange={(e) => set(opt.key, e.target.checked)} className="mt-1 accent-primary" />
                <span><span className="block font-medium text-gray-900">{opt.title}</span><span className="text-sm text-gray-600">{opt.text}</span></span>
              </label>
            ))}
            <label className="block p-4 bg-gray-50 rounded-xl">
              <span className="block font-medium text-gray-900">Plan non remboursable</span>
              <span className="block text-sm text-gray-600 mb-2">Remise accordée en échange d'un paiement sans remboursement (0 = non proposé).</span>
              <div className="flex items-center gap-2 w-40"><input type="number" min={0} max={50} value={draft.nonRefundableDiscount} onChange={(e) => set('nonRefundableDiscount', e.target.value)} className="input" /> %</div>
            </label>
          </div>
        )
      case 11:
        return (
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Déjà présent sur un autre site de réservation ? Collez son lien iCal d'export pour importer vos indisponibilités et éviter les doubles réservations. Le lien d'export HomeSweetLoc sera disponible dans l'extranet (onglet Connectivité).
            </p>
            <input value={draft.icalImportUrl} onChange={(e) => set('icalImportUrl', e.target.value)} placeholder="https://…/calendar.ics (optionnel)" className="input" />
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-surface py-12">
      <div className="max-w-3xl mx-auto px-4">
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold text-gray-900 mb-2">
          Inscrire mon établissement
        </motion.h1>
        <p className="text-gray-600 mb-8">Étape {step + 1} sur {STEPS.length} — votre progression est enregistrée automatiquement.</p>

        <div className="flex gap-1 mb-8">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              title={label}
              onClick={() => i <= step && setStep(i)}
              className={`h-2 flex-1 rounded-full ${i < step ? 'bg-primary' : i === step ? 'bg-secondary' : 'bg-gray-200'}`}
            />
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">{STEPS[step]}</h2>
          {renderStep()}
          {error && (
            <p className="mt-4 text-sm text-accent flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {error}</p>
          )}
          <div className="flex justify-between mt-8 pt-6 border-t border-gray-100">
            <button type="button" onClick={() => { setError(null); setStep((s) => Math.max(0, s - 1)) }} disabled={step === 0} className="btn-outline flex items-center gap-1 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" /> Précédent
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={next} className="btn-primary flex items-center gap-1">
                Suivant <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={submitting} className="btn-secondary disabled:opacity-60">
                {submitting ? 'Envoi…' : "Envoyer pour validation"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default HostOnboarding
