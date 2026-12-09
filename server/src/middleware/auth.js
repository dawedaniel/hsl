import { verifyToken } from '../utils/jwt.js'
import { query } from '../db.js'

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ error: 'Authentification requise.' })
  }

  try {
    const payload = verifyToken(token)
    const result = await query('SELECT * FROM users WHERE id = $1', [payload.sub])
    const user = result.rows[0]
    if (!user) {
      return res.status(401).json({ error: 'Utilisateur introuvable.' })
    }
    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ error: 'Token invalide ou expiré.' })
  }
}

// Comme requireAuth, mais ne bloque pas les visiteurs anonymes : req.user
// est simplement renseigné si un token valide est fourni (ex. pour appliquer
// la remise fidélité dans un devis public).
export async function optionalAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return next()
  try {
    const payload = verifyToken(token)
    const result = await query('SELECT * FROM users WHERE id = $1', [payload.sub])
    if (result.rows[0]) req.user = result.rows[0]
  } catch {
    // Token invalide : on continue en anonyme.
  }
  next()
}

// À utiliser après requireAuth : vérifie que l'utilisateur a l'un des rôles autorisés.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.account_type)) {
      return res.status(403).json({ error: 'Accès refusé : droits insuffisants.' })
    }
    next()
  }
}
