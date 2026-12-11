import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, Eye, EyeOff, User, Home, Check, AlertCircle, Briefcase } from 'lucide-react'
import { useAuth, PublicAccountType, PartnerType } from '../context/AuthContext'
import SocialLoginButtons from '../components/SocialLoginButtons'

const partnerTypeOptions: { value: PartnerType; label: string }[] = [
  { value: 'agence_immobiliere', label: 'Agence immobilière' },
  { value: 'hotel_residence', label: 'Hôtel / résidence' },
  { value: 'transport', label: 'Entreprise de transport' },
  { value: 'agence_voyage', label: 'Agence de voyage' },
  { value: 'assurance', label: "Partenaire d'assurance" },
  { value: 'autre', label: 'Autre' },
]

const Register = () => {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    accountType: 'traveler' as PublicAccountType,
    companyName: '',
    partnerType: 'autre' as PartnerType,
    acceptTerms: false
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    if (!formData.acceptTerms) {
      setError('Veuillez accepter les conditions d\'utilisation.')
      return
    }
    if (formData.accountType === 'partner' && !formData.companyName.trim()) {
      setError("Veuillez indiquer le nom de votre entreprise.")
      return
    }

    setIsLoading(true)
    const result = await register({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
      accountType: formData.accountType,
      ...(formData.accountType === 'partner'
        ? { companyName: formData.companyName, partnerType: formData.partnerType }
        : {}),
    })
    setIsLoading(false)

    if (result.success) {
      navigate('/dashboard')
    } else {
      setError(result.error ?? 'Inscription impossible.')
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    })
  }

  const benefits = [
    'Réservation instantanée',
    'Support client 24h/7j',
    'Annulation flexible',
    'Paiement sécurisé',
    'Avis vérifiés',
    'Programme de fidélité'
  ]

  return (
    <div className="min-h-screen bg-surface py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden lg:flex flex-col justify-center"
          >
            <div className="mb-8">
              <Link to="/" className="inline-flex items-center space-x-2 mb-6">
                <img src="/images/logo.png" alt="HomeSweetLoc" className="w-12 h-12 object-contain" />
                <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
              </Link>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">Rejoignez notre communauté</h1>
              <p className="text-xl text-gray-600 mb-8">
                Découvrez des milliers d'hébergements uniques et vivez des expériences inoubliables.
              </p>
            </div>

            <div className="space-y-4">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={benefit}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * index }}
                  className="flex items-center space-x-3"
                >
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-gray-700 font-medium">{benefit}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-xl p-8"
          >
            <div className="lg:hidden text-center mb-8">
              <Link to="/" className="inline-flex items-center space-x-2 mb-6">
                <img src="/images/logo.png" alt="HomeSweetLoc" className="w-12 h-12 object-contain" />
                <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
              </Link>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Créer un compte</h2>
              <p className="text-gray-600">Rejoignez notre communauté</p>
            </div>

            <div className="hidden lg:block text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Créer un compte</h2>
              <p className="text-gray-600">Commencez votre aventure avec nous</p>
            </div>

            {error && (
              <div className="flex items-start space-x-2 bg-accent/10 text-accent rounded-xl p-4 mb-6">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span className="text-sm">{error}</span>
              </div>
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">Type de compte</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className={`relative flex items-center p-4 lg:flex-col lg:justify-center lg:p-3 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                  formData.accountType === 'traveler' ? 'border-primary bg-primary/5' : 'border-gray-200  hover:border-gray-300'
                }`}>
                  <input
                    type="radio"
                    name="accountType"
                    value="traveler"
                    checked={formData.accountType === 'traveler'}
                    onChange={handleInputChange}
                    className="sr-only"
                  />
                  <div className="flex items-center space-x-3 lg:flex-col lg:space-x-0 lg:space-y-2 lg:text-center">
                    <User className="w-6 h-6 text-primary" />
                    <div>
                      <div className="font-semibold text-gray-900">Voyageur</div>
                      <div className="text-sm text-gray-600 lg:hidden">Je cherche un hébergement</div>
                    </div>
                  </div>
                </label>

                <label className={`relative flex items-center p-4 lg:flex-col lg:justify-center lg:p-3 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                  formData.accountType === 'host' ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'
                }`}>
                  <input
                    type="radio"
                    name="accountType"
                    value="host"
                    checked={formData.accountType === 'host'}
                    onChange={handleInputChange}
                    className="sr-only"
                  />
                  <div className="flex items-center space-x-3 lg:flex-col lg:space-x-0 lg:space-y-2 lg:text-center">
                    <Home className="w-6 h-6 text-secondary" />
                    <div>
                      <div className="font-semibold text-gray-900">Hôte</div>
                      <div className="text-sm text-gray-600 lg:hidden">Je loue mon bien</div>
                    </div>
                  </div>
                </label>

                <label className={`relative flex items-center p-4 lg:flex-col lg:justify-center lg:p-3 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                  formData.accountType === 'partner' ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'
                }`}>
                  <input
                    type="radio"
                    name="accountType"
                    value="partner"
                    checked={formData.accountType === 'partner'}
                    onChange={handleInputChange}
                    className="sr-only"
                  />
                  <div className="flex items-center space-x-3 lg:flex-col lg:space-x-0 lg:space-y-2 lg:text-center">
                    <Briefcase className="w-6 h-6 text-accent" />
                    <div>
                      <div className="font-semibold text-gray-900">Partenaire</div>
                      <div className="text-sm text-gray-600 lg:hidden">Agence, hôtel, transport...</div>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {formData.accountType === 'partner' && (
              <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom de l'entreprise</label>
                  <input
                    type="text"
                    name="companyName"
                    required
                    value={formData.companyName}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Ex. VoyagesCam"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type d'activité</label>
                  <select
                    name="partnerType"
                    value={formData.partnerType}
                    onChange={handleInputChange}
                    className="input"
                  >
                    {partnerTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                  <input
                    type="text"
                    name="firstName"
                    required
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Votre prénom"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                  <input
                    type="text"
                    name="lastName"
                    required
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className="input"
                    placeholder="Votre nom"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Adresse email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    className="input !pl-10"
                    placeholder="votre@email.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    className="input !pl-10 !pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirmer le mot de passe</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className="input !pl-10 !pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  required
                  checked={formData.acceptTerms}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary mt-1"
                />
                <label className="text-sm text-gray-600">
                  J'accepte les{' '}
                  <Link to="/terms" className="text-primary hover:text-primary/80 transition-colors duration-200">conditions d'utilisation</Link>{' '}
                  et la{' '}
                  <Link to="/privacy" className="text-primary hover:text-primary/80 transition-colors duration-200">politique de confidentialité</Link>
                </label>
              </div>

              <button type="submit" disabled={isLoading} className="w-full btn-primary flex items-center justify-center">
                {isLoading ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Créer mon compte'
                )}
              </button>
            </form>

            {formData.accountType === 'traveler' && (
              <SocialLoginButtons redirectTo="/dashboard" actionLabel="S'inscrire avec" />
            )}

            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Déjà un compte ?{' '}
                <Link to="/login" className="text-primary hover:text-primary/80 font-semibold transition-colors duration-200">
                  Se connecter
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default Register
