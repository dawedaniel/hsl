import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router({ mergeParams: true })

const VERIFIED_SQL = `EXISTS (
  SELECT 1 FROM bookings b WHERE b.user_id = r.user_id AND b.property_id = r.property_id
    AND b.payment_status = 'paid' AND b.status != 'cancelled'
) AS verified`

function toReviewResponse(row) {
  return {
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    author: `${row.first_name} ${row.last_name.charAt(0)}.`,
    // Avis vérifié : l'auteur a réellement payé un séjour dans cet hébergement.
    verified: !!row.verified,
    hostReply: row.host_reply || null,
    hostReplyAt: row.host_reply_at || null,
  }
}

router.get('/', async (req, res) => {
  const result = await query(
    `SELECT r.*, u.first_name, u.last_name, ${VERIFIED_SQL}
     FROM reviews r
     JOIN users u ON u.id = r.user_id
     WHERE r.property_id = $1
     ORDER BY r.created_at DESC`,
    [req.params.propertyId]
  )
  res.json({ reviews: result.rows.map(toReviewResponse) })
})

router.post('/', requireAuth, async (req, res) => {
  const { rating, comment } = req.body || {}
  const numericRating = Number(rating)

  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'La note doit être un entier entre 1 et 5.' })
  }
  if (!comment || !comment.trim()) {
    return res.status(400).json({ error: 'Le commentaire est requis.' })
  }

  const propertyResult = await query('SELECT id FROM properties WHERE id = $1', [req.params.propertyId])
  if (!propertyResult.rows[0]) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }

  // Un avis par voyageur et par hébergement ; un nouvel envoi met à jour l'avis existant.
  await query(
    `INSERT INTO reviews (id, property_id, user_id, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (property_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = now()`,
    [randomUUID(), req.params.propertyId, req.user.id, numericRating, comment.trim()]
  )

  const result = await query(
    `SELECT r.*, u.first_name, u.last_name, ${VERIFIED_SQL}
     FROM reviews r
     JOIN users u ON u.id = r.user_id
     WHERE r.property_id = $1 AND r.user_id = $2`,
    [req.params.propertyId, req.user.id]
  )

  res.status(201).json({ review: toReviewResponse(result.rows[0]) })
})

export default router
