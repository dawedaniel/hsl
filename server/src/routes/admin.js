import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))

function toPublicUser(row) {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    accountType: row.account_type,
    isVerified: !!row.is_verified,
    createdAt: row.created_at
  }
}

router.get('/stats', async (req, res) => {
  const [users, properties, bookings, revenue, pendingProperties, pendingHosts, pendingPayouts, pendingPartners] = await Promise.all([
    query('SELECT COUNT(*)::int AS count FROM users'),
    query('SELECT COUNT(*)::int AS count FROM properties'),
    query('SELECT COUNT(*)::int AS count FROM bookings'),
    query(`SELECT COALESCE(SUM(total), 0)::int AS total FROM bookings WHERE payment_status = 'paid'`),
    query(`SELECT COUNT(*)::int AS count FROM properties WHERE is_published = false`),
    query(`SELECT COUNT(*)::int AS count FROM users WHERE account_type = 'host' AND is_verified = false`),
    query(`SELECT COUNT(*)::int AS count FROM payouts WHERE status = 'requested'`),
    query(`SELECT COUNT(*)::int AS count FROM partner_profiles WHERE status = 'pending'`)
  ])

  res.json({
    userCount: users.rows[0].count,
    propertyCount: properties.rows[0].count,
    bookingCount: bookings.rows[0].count,
    totalRevenue: revenue.rows[0].total,
    pendingProperties: pendingProperties.rows[0].count,
    pendingHosts: pendingHosts.rows[0].count,
    pendingPayouts: pendingPayouts.rows[0].count,
    pendingPartners: pendingPartners.rows[0].count
  })
})

// Inscrits à la newsletter (actifs uniquement), du plus récent au plus ancien.
// unsubscribeUrl : le lien personnel à mettre dans chaque email envoyé.
router.get('/newsletter', async (req, res) => {
  const siteUrl = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/$/, '')
  const [active, unsubscribed] = await Promise.all([
    query(
      `SELECT id, email, language, created_at, unsubscribe_token FROM newsletter_subscribers
       WHERE unsubscribed_at IS NULL ORDER BY created_at DESC`
    ),
    query('SELECT COUNT(*)::int AS count FROM newsletter_subscribers WHERE unsubscribed_at IS NOT NULL')
  ])
  res.json({
    count: active.rows.length,
    unsubscribedCount: unsubscribed.rows[0].count,
    subscribers: active.rows.map((r) => ({
      id: r.id,
      email: r.email,
      language: r.language,
      createdAt: r.created_at,
      unsubscribeUrl: `${siteUrl}/newsletter/unsubscribe?token=${r.unsubscribe_token}`
    }))
  })
})

// Suppression définitive d'un inscrit (ex. demande d'effacement de ses données).
router.delete('/newsletter/:id', async (req, res) => {
  const result = await query('DELETE FROM newsletter_subscribers WHERE id = $1 RETURNING id', [req.params.id])
  if (!result.rows[0]) return res.status(404).json({ error: 'Inscrit introuvable.' })
  res.status(204).end()
})

router.get('/users', async (req, res) => {
  const result = await query('SELECT * FROM users ORDER BY created_at DESC')
  res.json({ users: result.rows.map(toPublicUser) })
})

router.patch('/users/:id/role', async (req, res) => {
  const { accountType } = req.body || {}
  if (!['traveler', 'host', 'admin', 'partner'].includes(accountType)) {
    return res.status(400).json({ error: 'Rôle invalide.' })
  }
  const result = await query(
    'UPDATE users SET account_type = $1 WHERE id = $2 RETURNING *',
    [accountType, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Utilisateur introuvable.' })
  }
  res.json({ user: toPublicUser(result.rows[0]) })
})

// Validation d'un compte propriétaire par l'administrateur.
router.patch('/users/:id/verify', async (req, res) => {
  const { isVerified } = req.body || {}
  const result = await query(
    'UPDATE users SET is_verified = $1 WHERE id = $2 RETURNING *',
    [!!isVerified, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Utilisateur introuvable.' })
  }
  res.json({ user: toPublicUser(result.rows[0]) })
})

router.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' })
  }
  await query('DELETE FROM users WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

router.get('/properties', async (req, res) => {
  const result = await query(
    `SELECT p.*, u.first_name AS host_first_name, u.last_name AS host_last_name, u.email AS host_email,
            u.is_verified AS host_verified
     FROM properties p
     LEFT JOIN users u ON u.id = p.host_id
     ORDER BY p.created_at DESC`
  )
  res.json({
    properties: result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      type: row.type,
      location: row.location,
      price: row.price,
      featured: !!row.featured,
      isPublished: !!row.is_published,
      hostName: row.host_first_name ? `${row.host_first_name} ${row.host_last_name}` : 'Sans hôte',
      hostEmail: row.host_email || null,
      hostVerified: !!row.host_verified,
      createdAt: row.created_at
    }))
  })
})

router.patch('/properties/:id/featured', async (req, res) => {
  const { featured } = req.body || {}
  const result = await query(
    'UPDATE properties SET featured = $1 WHERE id = $2 RETURNING id',
    [!!featured, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  res.json({ success: true })
})

// Validation / dépublication d'un hébergement par l'administrateur, avant
// qu'il n'apparaisse (ou plus) sur le site public.
router.patch('/properties/:id/publish', async (req, res) => {
  const { isPublished } = req.body || {}
  const result = await query(
    'UPDATE properties SET is_published = $1 WHERE id = $2 RETURNING id',
    [!!isPublished, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  res.json({ success: true })
})

router.delete('/properties/:id', async (req, res) => {
  await query('DELETE FROM properties WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

router.get('/bookings', async (req, res) => {
  const result = await query(
    `SELECT b.*, p.title AS property_title,
            u.first_name AS traveler_first_name, u.last_name AS traveler_last_name
     FROM bookings b
     JOIN properties p ON p.id = b.property_id
     JOIN users u ON u.id = b.user_id
     ORDER BY b.created_at DESC`
  )
  res.json({
    bookings: result.rows.map((row) => ({
      id: row.id,
      propertyTitle: row.property_title,
      travelerName: `${row.traveler_first_name} ${row.traveler_last_name}`,
      checkIn: row.check_in,
      checkOut: row.check_out,
      total: row.total,
      status: row.status,
      paymentStatus: row.payment_status,
      refundStatus: row.refund_status,
      createdAt: row.created_at
    }))
  })
})

// Marque le remboursement d'une réservation comme traité (la simulation de
// paiement ne rembourse pas automatiquement ; l'admin confirme ici qu'il a
// bien été effectué, par Mobile Money/carte, en dehors de la plateforme).
router.patch('/bookings/:id/refund', async (req, res) => {
  const result = await query(
    `UPDATE bookings SET refund_status = 'refunded' WHERE id = $1 RETURNING id`,
    [req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Réservation introuvable.' })
  }
  res.json({ success: true })
})

// Réglages de la plateforme (taux de commission).
router.get('/settings', async (req, res) => {
  const result = await query('SELECT commission_rate FROM platform_settings WHERE id = 1')
  res.json({ commissionRate: Number(result.rows[0]?.commission_rate ?? 10) })
})

router.patch('/settings', async (req, res) => {
  const commissionRate = Number(req.body?.commissionRate)
  if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 100) {
    return res.status(400).json({ error: 'Le taux de commission doit être compris entre 0 et 100.' })
  }
  await query('UPDATE platform_settings SET commission_rate = $1 WHERE id = 1', [commissionRate])
  res.json({ commissionRate })
})

// Demandes de versement des hôtes.
router.get('/payouts', async (req, res) => {
  const result = await query(
    `SELECT po.*, u.first_name, u.last_name, u.email
     FROM payouts po
     JOIN users u ON u.id = po.host_id
     ORDER BY po.created_at DESC`
  )
  res.json({
    payouts: result.rows.map((row) => ({
      id: row.id,
      hostName: `${row.first_name} ${row.last_name}`,
      hostEmail: row.email,
      amount: row.amount,
      status: row.status,
      createdAt: row.created_at,
      processedAt: row.processed_at
    }))
  })
})

router.patch('/payouts/:id', async (req, res) => {
  const { status } = req.body || {}
  if (!['paid', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Statut invalide.' })
  }
  const result = await query(
    'UPDATE payouts SET status = $1, processed_at = now() WHERE id = $2 RETURNING id',
    [status, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Demande de versement introuvable.' })
  }
  res.json({ success: true })
})

// Modération des avis clients.
router.get('/reviews', async (req, res) => {
  const result = await query(
    `SELECT r.*, p.title AS property_title, u.first_name, u.last_name
     FROM reviews r
     JOIN properties p ON p.id = r.property_id
     JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC`
  )
  res.json({
    reviews: result.rows.map((row) => ({
      id: row.id,
      propertyTitle: row.property_title,
      author: `${row.first_name} ${row.last_name}`,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at
    }))
  })
})

router.delete('/reviews/:id', async (req, res) => {
  await query('DELETE FROM reviews WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

// Gestion des comptes partenaires (agences, hôtels, transport, voyage, assurance...).
router.get('/partners', async (req, res) => {
  const result = await query(
    `SELECT pp.*, u.email, u.first_name, u.last_name, u.created_at AS user_created_at
     FROM partner_profiles pp
     JOIN users u ON u.id = pp.id
     ORDER BY pp.created_at DESC`
  )
  res.json({
    partners: result.rows.map((row) => ({
      id: row.id,
      companyName: row.company_name,
      partnerType: row.partner_type,
      description: row.description,
      phone: row.phone,
      website: row.website,
      logoUrl: row.logo_url,
      status: row.status,
      contactName: `${row.first_name} ${row.last_name}`,
      email: row.email,
      createdAt: row.created_at
    }))
  })
})

// Validation / rejet d'un compte partenaire par l'administrateur.
router.patch('/partners/:id/status', async (req, res) => {
  const { status } = req.body || {}
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Statut invalide.' })
  }
  const result = await query(
    'UPDATE partner_profiles SET status = $1 WHERE id = $2 RETURNING id',
    [status, req.params.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Partenaire introuvable.' })
  }
  res.json({ success: true })
})

export default router
