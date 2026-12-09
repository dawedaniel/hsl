import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Crown, Check, Percent, Coffee, ArrowUpCircle, Home, Plane, CarFront, Car, Ticket } from 'lucide-react'
import { apiFetch } from '../lib/api'
import { Loyalty } from '../types'
import { useAuth } from '../context/AuthContext'

const levels = [
  {
    level: 1,
    name: 'Niveau 1',
    condition: 'Dès votre inscription',
    benefits: [
      { icon: Percent, text: '10 % de remise sur les séjours participants' },
      { icon: Percent, text: '10 % de remise sur les voitures participantes' },
    ],
  },
  {
    level: 2,
    name: 'Niveau 2',
    condition: 'Après 5 réservations',
    benefits: [
      { icon: Percent, text: "Jusqu'à 15 % de remise sur les séjours et voitures participants" },
      { icon: Coffee, text: 'Petit-déjeuner offert sur certains séjours' },
      { icon: ArrowUpCircle, text: 'Surclassement selon disponibilité sur certains séjours' },
    ],
  },
]

// Programme de fidélité HomeSweet Club : présentation et progression du
// membre connecté.
const Club = () => {
  const { user } = useAuth()
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null)

  useEffect(() => {
    if (!user) {
      setLoyalty(null)
      return
    }
    apiFetch<{ loyalty: Loyalty }>('/loyalty/me', { auth: true })
      .then((d) => setLoyalty(d.loyalty))
      .catch(() => setLoyalty(null))
  }, [user])

  const progress = loyalty
    ? loyalty.level >= 2
      ? 100
      : Math.round((loyalty.completedBookings / (loyalty.nextLevelAt ?? 5)) * 100)
    : 0

  return (
    <div className="min-h-screen bg-surface">
      <section className="hero-pattern py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Crown className="w-14 h-14 text-secondary mx-auto mb-4" />
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-bold text-gray-900 mb-4">
            HomeSweet <span className="text-gradient">Club</span>
          </motion.h1>
          <p className="text-xl text-gray-600">
            Notre programme de fidélité gratuit : plus vous voyagez avec nous, plus vous économisez.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-12 space-y-10">
        {user && loyalty ? (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-sm text-gray-500">Votre statut</p>
                <p className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <Crown className="w-6 h-6 text-secondary" /> {loyalty.levelName}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Réservations effectuées</p>
                <p className="text-2xl font-bold text-primary">{loyalty.completedBookings}</p>
              </div>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 mb-2">
              <div className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-sm text-gray-600">
              {loyalty.level >= 2
                ? 'Vous avez atteint le niveau maximum. Merci pour votre fidélité !'
                : `Encore ${loyalty.bookingsToNextLevel} réservation${loyalty.bookingsToNextLevel > 1 ? 's' : ''} pour atteindre le niveau 2.`}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <p className="text-gray-700 mb-4">Créez un compte gratuit pour devenir membre du Niveau 1 immédiatement.</p>
            <div className="flex justify-center gap-3">
              <Link to="/register" className="btn-primary">Devenir membre</Link>
              <Link to="/login" className="btn-secondary">Se connecter</Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {levels.map((lvl) => (
            <div
              key={lvl.level}
              className={`bg-white rounded-2xl shadow p-8 border-2 ${loyalty?.level === lvl.level ? 'border-secondary' : 'border-transparent'}`}
            >
              <p className="text-sm font-semibold text-secondary uppercase tracking-wide">{lvl.condition}</p>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{lvl.name}</h2>
              <ul className="space-y-3">
                {lvl.benefits.map((b) => (
                  <li key={b.text} className="flex items-start gap-3 text-gray-700">
                    <b.icon className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" /> {b.text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Chaque réservation compte</h2>
          <p className="text-gray-600 mb-6">
            Hébergements, vols, voitures, taxis et activités : toute réservation payée et non annulée fait progresser votre niveau.
            Les offres participantes sont signalées par le badge « HomeSweet Club » ; la remise est appliquée automatiquement au moment de réserver.
          </p>
          <div className="flex flex-wrap gap-3">
            {[
              { to: '/properties', icon: Home, label: 'Hébergements' },
              { to: '/flights', icon: Plane, label: 'Vols' },
              { to: '/car-rentals', icon: CarFront, label: 'Voitures' },
              { to: '/airport-taxis', icon: Car, label: 'Taxis' },
              { to: '/attractions', icon: Ticket, label: 'Activités' },
            ].map((l) => (
              <Link key={l.to} to={l.to} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium hover:bg-primary/20">
                <l.icon className="w-4 h-4" /> {l.label}
              </Link>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-6 flex items-center gap-1"><Check className="w-3 h-3" /> Programme gratuit, sans engagement.</p>
        </div>
      </div>
    </div>
  )
}

export default Club
