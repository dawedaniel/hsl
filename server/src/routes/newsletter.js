import { Router } from 'express'
import { randomUUID, randomBytes } from 'crypto'
import { query } from '../db.js'

// Inscription publique à la newsletter (formulaire du pied de page).
// La liste des inscrits se consulte côté admin : GET /api/admin/newsletter.
const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const LANGUAGES = new Set(['fr', 'en'])

// Limite simple en mémoire : 10 tentatives par adresse IP toutes les 10 minutes,
// pour éviter qu'un script remplisse la table.
const WINDOW_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 10
const attempts = new Map()

function tooManyAttempts(ip) {
  const now = Date.now()
  const recent = (attempts.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  attempts.set(ip, recent)
  if (attempts.size > 10000) {
    for (const [key, times] of attempts) {
      if (times.every((t) => now - t >= WINDOW_MS)) attempts.delete(key)
    }
  }
  return recent.length > MAX_ATTEMPTS
}

router.post('/subscribe', async (req, res) => {
  if (tooManyAttempts(req.ip)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessayez dans quelques minutes.' })
  }

  const email = String(req.body?.email || '').trim().toLowerCase()
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Adresse email invalide.' })
  }
  const language = LANGUAGES.has(req.body?.language) ? req.body.language : 'fr'

  // Nouvelle adresse : insertion. Adresse connue : réactivée si elle s'était désinscrite.
  const result = await query(
    `INSERT INTO newsletter_subscribers (id, email, language, unsubscribe_token)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE
       SET unsubscribed_at = NULL
     RETURNING (xmax = 0) AS inserted`,
    [randomUUID(), email, language, randomBytes(32).toString('hex')]
  )

  const alreadySubscribed = !result.rows[0].inserted
  res.status(alreadySubscribed ? 200 : 201).json({ subscribed: true, alreadySubscribed })
})

// Désinscription via le lien personnel envoyé dans chaque email :
// <site>/newsletter/unsubscribe?token=... (la page appelle cette route).
router.post('/unsubscribe', async (req, res) => {
  const token = String(req.body?.token || '')
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ error: 'Lien de désinscription invalide.' })
  }
  const result = await query(
    `UPDATE newsletter_subscribers
     SET unsubscribed_at = COALESCE(unsubscribed_at, now())
     WHERE unsubscribe_token = $1
     RETURNING email`,
    [token]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Lien de désinscription introuvable ou expiré.' })
  }
  res.json({ unsubscribed: true })
})

export default router
