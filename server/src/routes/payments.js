import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

const PROVIDERS = ['mtn_momo', 'orange_money', 'card']

function toPaymentResponse(row) {
  return {
    id: row.id,
    bookingId: row.booking_id,
    provider: row.provider,
    amount: row.amount,
    currency: row.currency,
    status: row.status,
    providerReference: row.provider_reference,
    createdAt: row.created_at
  }
}

// --- Simulateur de prestataire de paiement -------------------------------
// Aucune vraie transaction n'est effectuée : ceci imite la réponse d'un
// prestataire Mobile Money / carte bancaire, pour pouvoir brancher plus
// tard un vrai prestataire (CinetPay, Notch Pay, Stripe...) sans changer
// le reste de l'application. Pour démontrer la gestion des échecs :
//   - Mobile Money : un numéro se terminant par "0000" échoue (solde insuffisant simulé).
//   - Carte : un numéro de carte se terminant par "0000" échoue (carte refusée simulée).
export function simulateProviderCharge({ provider, phone, card }) {
  if (provider === 'card') {
    const digitsOnly = (card?.number || '').replace(/\s+/g, '')
    if (digitsOnly.endsWith('0000')) {
      return { success: false, reason: 'Carte refusée par la banque.' }
    }
    return { success: true }
  }

  // mtn_momo / orange_money
  const digitsOnly = (phone || '').replace(/\s+/g, '')
  if (digitsOnly.endsWith('0000')) {
    return { success: false, reason: 'Solde Mobile Money insuffisant.' }
  }
  return { success: true }
}

export function validatePaymentInput({ provider, phone, card }) {
  if (!PROVIDERS.includes(provider)) {
    return 'Moyen de paiement invalide.'
  }
  if (provider === 'card') {
    const digitsOnly = (card?.number || '').replace(/\s+/g, '')
    if (!/^\d{12,19}$/.test(digitsOnly)) {
      return 'Numéro de carte invalide.'
    }
    if (!card?.expiry || !/^\d{2}\/\d{2}$/.test(card.expiry)) {
      return "Date d'expiration invalide (MM/AA)."
    }
    if (!card?.cvc || !/^\d{3,4}$/.test(card.cvc)) {
      return 'Code de sécurité (CVC) invalide.'
    }
  } else {
    const digitsOnly = (phone || '').replace(/\s+/g, '')
    if (!/^6\d{8}$/.test(digitsOnly)) {
      return 'Numéro Mobile Money invalide (format attendu : 6XXXXXXXX).'
    }
  }
  return null
}

router.post('/', async (req, res) => {
  const { bookingId, provider, phone, card } = req.body || {}

  if (!bookingId) {
    return res.status(400).json({ error: 'Réservation manquante.' })
  }

  const bookingResult = await query(
    'SELECT * FROM bookings WHERE id = $1 AND user_id = $2',
    [bookingId, req.user.id]
  )
  const booking = bookingResult.rows[0]
  if (!booking) {
    return res.status(404).json({ error: 'Réservation introuvable.' })
  }
  if (booking.payment_status === 'paid') {
    return res.status(409).json({ error: 'Cette réservation a déjà été payée.' })
  }
  if (booking.status === 'cancelled') {
    return res.status(409).json({ error: 'Cette réservation a été annulée.' })
  }

  // Si l'hébergement n'est pas en réservation instantanée, le paiement
  // n'est autorisé qu'une fois la demande confirmée par l'hôte.
  const propertyResult = await query('SELECT instant_book FROM properties WHERE id = $1', [booking.property_id])
  const requiresApproval = propertyResult.rows[0] && !propertyResult.rows[0].instant_book
  if (requiresApproval && booking.status !== 'confirmed') {
    return res.status(400).json({
      error: "Cette réservation doit d'abord être confirmée par l'hôte avant tout paiement."
    })
  }

  const validationError = validatePaymentInput({ provider, phone, card })
  if (validationError) {
    return res.status(400).json({ error: validationError })
  }

  await query('UPDATE bookings SET payment_status = $1 WHERE id = $2', ['pending', bookingId])

  const outcome = simulateProviderCharge({ provider, phone, card })
  const status = outcome.success ? 'succeeded' : 'failed'
  const providerReference = `MOCK-${randomUUID().slice(0, 8).toUpperCase()}`
  const paymentId = randomUUID()

  await query(
    `INSERT INTO payments (id, booking_id, user_id, provider, phone, amount, currency, status, provider_reference)
     VALUES ($1, $2, $3, $4, $5, $6, 'XAF', $7, $8)`,
    [
      paymentId,
      bookingId,
      req.user.id,
      provider,
      provider === 'card' ? null : (phone || '').replace(/\s+/g, ''),
      booking.total,
      status,
      providerReference
    ]
  )

  await query(
    `UPDATE bookings SET payment_status = $1, status = $2,
       paid_at = CASE WHEN $1 = 'paid' THEN now() ELSE paid_at END,
       confirmed_at = CASE WHEN $2 = 'confirmed' THEN COALESCE(confirmed_at, now()) ELSE confirmed_at END
     WHERE id = $3`, [
    outcome.success ? 'paid' : 'failed',
    outcome.success ? 'confirmed' : booking.status,
    bookingId
  ])

  const paymentResult = await query('SELECT * FROM payments WHERE id = $1', [paymentId])

  if (!outcome.success) {
    return res.status(402).json({
      error: outcome.reason || 'Le paiement a échoué.',
      payment: toPaymentResponse(paymentResult.rows[0])
    })
  }

  res.status(201).json({ payment: toPaymentResponse(paymentResult.rows[0]) })
})

router.get('/booking/:bookingId', async (req, res) => {
  const result = await query(
    `SELECT p.* FROM payments p
     JOIN bookings b ON b.id = p.booking_id
     WHERE p.booking_id = $1 AND b.user_id = $2
     ORDER BY p.created_at DESC
     LIMIT 1`,
    [req.params.bookingId, req.user.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Aucun paiement pour cette réservation.' })
  }
  res.json({ payment: toPaymentResponse(result.rows[0]) })
})

export default router
