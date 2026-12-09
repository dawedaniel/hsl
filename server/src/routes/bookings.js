import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { quoteStay, makeReference } from '../pricing.js'

const router = Router()
router.use(requireAuth)

function toBookingResponse(row) {
  return {
    id: row.id,
    reference: row.reference || row.id.slice(0, 8).toUpperCase(),
    propertyId: row.property_id,
    propertyTitle: row.property_title,
    propertyLocation: row.property_location,
    propertyImage: row.property_image || '',
    checkIn: row.check_in,
    checkOut: row.check_out,
    guests: row.guests,
    subtotal: row.subtotal,
    serviceFee: row.service_fee,
    discount: row.discount || 0,
    discountDetails: row.discount_details || null,
    total: row.total,
    status: row.status,
    paymentStatus: row.payment_status,
    refundStatus: row.refund_status,
    instantBook: !!row.instant_book,
    ratePlan: row.rate_plan || 'flexible',
    freeCancellation: (row.rate_plan || 'flexible') === 'flexible' && !!row.free_cancellation,
    perks: row.perks || [],
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
    paidAt: row.paid_at,
    cancelledAt: row.cancelled_at,
    modifiedAt: row.modified_at
  }
}

const SELECT_MINE = `
  SELECT b.*, p.title AS property_title, p.location AS property_location, p.instant_book, p.free_cancellation,
         (SELECT url FROM property_images WHERE property_id = p.id ORDER BY position ASC LIMIT 1) AS property_image
  FROM bookings b
  JOIN properties p ON p.id = b.property_id
  WHERE b.user_id = $1
  ORDER BY b.created_at DESC
`

async function findMine(userId, bookingId) {
  const result = await query(SELECT_MINE, [userId])
  return result.rows.find((b) => b.id === bookingId)
}

// Vérifie qu'aucune réservation (non annulée) ni période bloquée par l'hôte
// ne chevauche les dates demandées. excludeBookingId permet d'ignorer la
// réservation en cours de modification.
async function datesUnavailable(propertyId, checkIn, checkOut, excludeBookingId = null) {
  const overlap = await query(
    `SELECT 1 FROM bookings
     WHERE property_id = $1 AND status != 'cancelled'
       AND check_in < $2 AND check_out > $3
       AND ($4::text IS NULL OR id != $4)
     UNION ALL
     SELECT 1 FROM property_blocked_dates
     WHERE property_id = $1 AND start_date < $2 AND end_date > $3
     LIMIT 1`,
    [propertyId, checkOut, checkIn, excludeBookingId]
  )
  return !!overlap.rows[0]
}

router.get('/mine', async (req, res) => {
  const result = await query(SELECT_MINE, [req.user.id])
  res.json({ bookings: result.rows.map(toBookingResponse) })
})

router.post('/', async (req, res) => {
  const { propertyId, checkIn, checkOut, guests, ratePlan } = req.body || {}

  if (!propertyId || !checkIn || !checkOut || !guests) {
    return res.status(400).json({ error: 'Informations de réservation incomplètes.' })
  }

  const propResult = await query('SELECT * FROM properties WHERE id = $1', [propertyId])
  const property = propResult.rows[0]
  if (!property) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }

  if (Number(guests) > property.guests) {
    return res.status(400).json({ error: `Ce logement accueille au maximum ${property.guests} voyageurs.` })
  }

  // Le montant est TOUJOURS recalculé côté serveur (prix réel, promotions,
  // plan tarifaire et remise fidélité).
  const quote = await quoteStay({ property, checkIn, checkOut, ratePlan, userId: req.user.id })
  if (quote.error) {
    return res.status(400).json({ error: quote.error })
  }

  // Empêche le double-booking (réservations et dates bloquées par l'hôte).
  if (await datesUnavailable(propertyId, checkIn, checkOut)) {
    return res.status(409).json({ error: 'Ces dates ne sont plus disponibles pour cet hébergement.' })
  }

  const id = randomUUID()
  await query(
    `INSERT INTO bookings
       (id, user_id, property_id, check_in, check_out, guests, subtotal, service_fee, total, status, payment_status,
        rate_plan, discount, discount_details, perks, reference)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', 'unpaid', $10, $11, $12, $13, $14)`,
    [
      id, req.user.id, propertyId, checkIn, checkOut, Number(guests),
      quote.subtotal, quote.serviceFee, quote.total,
      quote.ratePlan, quote.discount,
      quote.discountLines.length ? quote.discountLines.map((l) => `${l.label} (-${l.percent} %)`).join(' · ') : null,
      quote.perks, makeReference()
    ]
  )

  res.status(201).json({ booking: toBookingResponse(await findMine(req.user.id, id)) })
})

// Modification des dates (et éventuellement du nombre de voyageurs) par le
// voyageur, jusqu'à 24h avant l'arrivée. Le prix est recalculé avec le même
// plan tarifaire. Si la réservation est déjà payée, la modification ne peut
// pas augmenter le montant (sinon il faut contacter le support) ; une
// éventuelle différence en faveur du voyageur est marquée à rembourser.
router.post('/:id/change-dates', async (req, res) => {
  const booking = await findMine(req.user.id, req.params.id)
  if (!booking) return res.status(404).json({ error: 'Réservation introuvable.' })
  if (booking.status === 'cancelled') {
    return res.status(400).json({ error: 'Cette réservation est annulée.' })
  }
  const hoursUntilCheckIn = (new Date(booking.check_in).getTime() - Date.now()) / (1000 * 60 * 60)
  if (hoursUntilCheckIn < 24) {
    return res.status(400).json({ error: 'Les dates ne peuvent plus être modifiées en ligne (arrivée dans moins de 24h).' })
  }

  const { checkIn, checkOut } = req.body || {}
  const guests = Number(req.body?.guests ?? booking.guests)
  if (!checkIn || !checkOut) return res.status(400).json({ error: 'Nouvelles dates requises.' })
  if (new Date(checkIn).getTime() < Date.now() - 24 * 3600 * 1000) {
    return res.status(400).json({ error: "La nouvelle date d'arrivée est déjà passée." })
  }

  const propResult = await query('SELECT * FROM properties WHERE id = $1', [booking.property_id])
  const property = propResult.rows[0]
  if (guests > property.guests) {
    return res.status(400).json({ error: `Ce logement accueille au maximum ${property.guests} voyageurs.` })
  }

  const quote = await quoteStay({ property, checkIn, checkOut, ratePlan: booking.rate_plan, userId: req.user.id })
  if (quote.error) return res.status(400).json({ error: quote.error })

  if (await datesUnavailable(property.id, checkIn, checkOut, booking.id)) {
    return res.status(409).json({ error: 'Ces nouvelles dates ne sont pas disponibles.' })
  }

  const isPaid = booking.payment_status === 'paid'
  if (isPaid && quote.total > booking.total) {
    return res.status(400).json({
      error: `Ces dates coûtent ${quote.total - booking.total} de plus que le montant déjà payé. Contactez le support pour cette modification.`
    })
  }
  const refundStatus = isPaid && quote.total < booking.total ? 'requested' : booking.refund_status

  await query(
    `UPDATE bookings
     SET check_in = $1, check_out = $2, guests = $3, subtotal = $4, service_fee = $5, total = $6,
         discount = $7, refund_status = $8, modified_at = now()
     WHERE id = $9`,
    [
      checkIn, checkOut, guests,
      isPaid ? booking.subtotal : quote.subtotal,
      isPaid ? booking.service_fee : quote.serviceFee,
      isPaid ? booking.total : quote.total,
      isPaid ? booking.discount : quote.discount,
      refundStatus, booking.id
    ]
  )

  res.json({ booking: toBookingResponse(await findMine(req.user.id, booking.id)) })
})

// Annulation par le voyageur lui-même, "selon les conditions" : la
// réservation doit lui appartenir, ne pas être déjà annulée, et l'arrivée
// doit être à plus de 24h (au-delà, l'annulation doit passer par le
// support). Un remboursement n'est demandé que si le séjour bénéficiait de
// l'annulation gratuite (plan flexible sur un hébergement qui la propose).
router.post('/:id/cancel', async (req, res) => {
  const booking = await findMine(req.user.id, req.params.id)
  if (!booking) {
    return res.status(404).json({ error: 'Réservation introuvable.' })
  }
  if (booking.status === 'cancelled') {
    return res.status(400).json({ error: 'Cette réservation est déjà annulée.' })
  }

  const hoursUntilCheckIn = (new Date(booking.check_in).getTime() - Date.now()) / (1000 * 60 * 60)
  if (hoursUntilCheckIn < 24) {
    return res.status(400).json({
      error: "Cette réservation ne peut plus être annulée en ligne (arrivée dans moins de 24h). Contactez le support."
    })
  }

  const refundable = (booking.rate_plan || 'flexible') === 'flexible' && !!booking.free_cancellation
  const refundStatus = booking.payment_status === 'paid' && refundable ? 'requested' : booking.refund_status
  await query(
    `UPDATE bookings SET status = 'cancelled', refund_status = $1, cancelled_at = now() WHERE id = $2`,
    [refundStatus, req.params.id]
  )

  res.json({ booking: toBookingResponse(await findMine(req.user.id, req.params.id)) })
})

export default router
