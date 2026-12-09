import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Home, ArrowLeft, CheckCircle } from 'lucide-react'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-8"
        >
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center space-x-2 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                <Home className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold text-gradient">HomeSweetLoc</span>
            </Link>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Mot de passe oublié</h2>
            <p className="text-gray-600">
              Indiquez votre email, nous vous enverrons les instructions pour le réinitialiser.
            </p>
          </div>

          {submitted ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-gray-700 mb-6">
                Si un compte existe pour <strong>{email}</strong>, un email de réinitialisation vient de lui être envoyé.
              </p>
              <Link to="/login" className="btn-primary inline-block">
                Retour à la connexion
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Adresse email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input pl-10"
                    placeholder="votre@email.com"
                  />
                </div>
              </div>

              <button type="submit" className="w-full btn-primary">Envoyer les instructions</button>

              <Link
                to="/login"
                className="flex items-center justify-center space-x-2 text-sm text-gray-600 hover:text-primary transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour à la connexion</span>
              </Link>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  )
}

export default ForgotPassword
