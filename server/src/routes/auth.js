import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { signToken } from '../utils/jwt.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

function toPublicUser(row) {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    accountType: row.account_type,
    avatar: row.avatar,
    rating: row.rating,
    reviewCount: row.review_count,
    isSuperhost: row.is_superhost,
    isVerified: row.is_verified
  }
}

router.post('/register', async (req, res) => {
  const { email, password, firstName, lastName, accountType, companyName, partnerType } = req.body || {}

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'Tous les champs sont requis.' })
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' })
  }

  // Inscription publique : voyageur, hôte ou partenaire — jamais admin.
  const safeAccountType = ['host', 'partner'].includes(accountType) ? accountType : 'traveler'

  if (safeAccountType === 'partner' && !companyName) {
    return res.status(400).json({ error: "Le nom de l'entreprise est requis pour un compte partenaire." })
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()])
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' })
  }

  const id = randomUUID()
  const passwordHash = bcrypt.hashSync(password, 10)

  const result = await query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, account_type)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [id, email.toLowerCase(), passwordHash, firstName, lastName, safeAccountType]
  )

  const user = result.rows[0]

  if (safeAccountType === 'partner') {
    const safePartnerType = [
      'agence_immobiliere', 'hotel_residence', 'transport', 'agence_voyage', 'assurance', 'autre'
    ].includes(partnerType) ? partnerType : 'autre'

    await query(
      `INSERT INTO partner_profiles (id, company_name, partner_type)
       VALUES ($1, $2, $3)`,
      [id, companyName, safePartnerType]
    )
  }

  const token = signToken({ sub: user.id })
  res.status(201).json({ token, user: toPublicUser(user) })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}

  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' })
  }

  const result = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()])
  const user = result.rows[0]
  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    if (user && !user.password_hash) {
      return res.status(401).json({
        error: 'Ce compte a été créé via Google ou Facebook. Utilisez ce mode de connexion.'
      })
    }
    return res.status(401).json({ error: 'Email ou mot de passe incorrect.' })
  }

  const token = signToken({ sub: user.id })
  res.json({ token, user: toPublicUser(user) })
})

// --- Connexion sociale (Google / Facebook) --------------------------------
//
// Principe : le bouton frontend obtient un jeton d'accès directement auprès
// du fournisseur (Google Identity Services / Facebook SDK JS, chargés depuis
// leurs CDN officiels dans le navigateur de l'utilisateur), puis l'envoie
// ici. Le serveur revérifie ce jeton auprès du fournisseur (jamais de
// confiance aveugle dans ce que le client affirme), récupère l'identité
// réelle (email, nom) et crée ou retrouve le compte correspondant.
//
// Pour fonctionner réellement, l'app doit avoir été enregistrée auprès de
// Google Cloud Console / Facebook for Developers, et les identifiants
// placés dans les .env (voir server/README.md et .env.example) :
//   - VITE_GOOGLE_CLIENT_ID (frontend) / GOOGLE_CLIENT_ID (backend, optionnel
//     pour vérifier que le jeton a bien été émis pour CETTE app)
//   - VITE_FACEBOOK_APP_ID (frontend)
// Sans ces identifiants, les boutons restent visibles mais désactivés avec
// un message explicite (voir SocialLoginButtons.tsx côté frontend).

async function findOrCreateSocialUser({ provider, providerId, email, firstName, lastName }) {
  const column = provider === 'google' ? 'google_id' : 'facebook_id'

  const byProvider = await query(`SELECT * FROM users WHERE ${column} = $1`, [providerId])
  if (byProvider.rows[0]) return byProvider.rows[0]

  const normalizedEmail = (email || '').toLowerCase()

  if (normalizedEmail) {
    const byEmail = await query('SELECT * FROM users WHERE email = $1', [normalizedEmail])
    if (byEmail.rows[0]) {
      // Compte existant (créé par email/mot de passe) : on le relie au
      // fournisseur social pour les connexions futures.
      const updated = await query(
        `UPDATE users SET ${column} = $1 WHERE id = $2 RETURNING *`,
        [providerId, byEmail.rows[0].id]
      )
      return updated.rows[0]
    }
  }

  const id = randomUUID()
  const fallbackEmail = normalizedEmail || `${provider}-${providerId}@users.homesweetloc.fr`
  const created = await query(
    `INSERT INTO users (id, email, password_hash, first_name, last_name, account_type, is_verified, ${column})
     VALUES ($1, $2, NULL, $3, $4, 'traveler', TRUE, $5)
     RETURNING *`,
    [id, fallbackEmail, firstName || 'Voyageur', lastName || '', providerId]
  )
  return created.rows[0]
}

router.post('/google', async (req, res) => {
  const { accessToken } = req.body || {}
  if (!accessToken) {
    return res.status(400).json({ error: "Jeton d'accès Google manquant." })
  }

  let profile
  try {
    const response = await fetch(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${encodeURIComponent(accessToken)}`
    )
    if (!response.ok) throw new Error('invalid token')
    profile = await response.json()
  } catch {
    return res.status(401).json({ error: 'Jeton Google invalide ou expiré.' })
  }

  if (!profile?.sub) {
    return res.status(401).json({ error: "Impossible de vérifier l'identité Google." })
  }

  const user = await findOrCreateSocialUser({
    provider: 'google',
    providerId: profile.sub,
    email: profile.email,
    firstName: profile.given_name,
    lastName: profile.family_name,
  })

  const token = signToken({ sub: user.id })
  res.json({ token, user: toPublicUser(user) })
})

router.post('/facebook', async (req, res) => {
  const { accessToken } = req.body || {}
  if (!accessToken) {
    return res.status(400).json({ error: "Jeton d'accès Facebook manquant." })
  }

  let profile
  try {
    const response = await fetch(
      `https://graph.facebook.com/me?fields=id,first_name,last_name,email&access_token=${encodeURIComponent(accessToken)}`
    )
    if (!response.ok) throw new Error('invalid token')
    profile = await response.json()
  } catch {
    return res.status(401).json({ error: 'Jeton Facebook invalide ou expiré.' })
  }

  if (!profile?.id) {
    return res.status(401).json({ error: "Impossible de vérifier l'identité Facebook." })
  }
  if (!profile.email) {
    return res.status(400).json({
      error: "Votre compte Facebook ne partage pas d'adresse email. Autorisez cette permission pour continuer."
    })
  }

  const user = await findOrCreateSocialUser({
    provider: 'facebook',
    providerId: profile.id,
    email: profile.email,
    firstName: profile.first_name,
    lastName: profile.last_name,
  })

  const token = signToken({ sub: user.id })
  res.json({ token, user: toPublicUser(user) })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: toPublicUser(req.user) })
})

// Étape "compte partenaire" de l'inscription d'un établissement : un
// voyageur déjà inscrit peut activer son compte hôte. Comme à l'inscription
// directe en tant qu'hôte, le compte reste à valider par un administrateur.
router.post('/become-host', requireAuth, async (req, res) => {
  if (req.user.account_type === 'host' || req.user.account_type === 'admin') {
    return res.json({ user: toPublicUser(req.user) })
  }
  if (req.user.account_type !== 'traveler') {
    return res.status(400).json({ error: 'Ce type de compte ne peut pas devenir hôte.' })
  }
  const result = await query(
    `UPDATE users SET account_type = 'host', is_verified = false WHERE id = $1 RETURNING *`,
    [req.user.id]
  )
  res.json({ user: toPublicUser(result.rows[0]) })
})

export default router
