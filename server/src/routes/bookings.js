import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

const SERVICE_FEE_RATE = 0.1

function nightsBetween(checkIn, checkOut) {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  const diffMs = end.getTime() - start.getTime()
  return Math.round(diffMs / (1000 * 60 * 60 * 24))
}

function toBookingResponse(row) {
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyTitle: row.property_title,
    propertyLocation: row.property_location,
    propertyImage: row.property_image || '',
    checkIn: row.check_in,
    checkOut: row.check_out,
    guests: row.guests,
    subtotal: row.subtotal,
    serviceFee: row.service_fee,
    total: row.total,
    status: row.status,
    paymentStatus: row.payment_status,
    refundStatus: row.refund_status,
    instantBook: !!row.instant_book,
    createdAt: row.created_at
  }
}

const SELECT_MINE = `
  SELECT b.*, p.title AS property_title, p.location AS property_location, p.instant_book,
         (SELECT url FROM property_images WHERE property_id = p.id ORDER BY position ASC LIMIT 1) AS property_image
  FROM bookings b
  JOIN properties p ON p.id = b.property_id
  WHERE b.user_id = $1
  ORDER BY b.created_at DESC
`

router.get('/mine', async (req, res) => {
  const result = await query(SELECT_MINE, [req.user.id])
  res.json({ bookings: result.rows.map(toBookingResponse) })
})

router.post('/', async (req, res) => {
  const { propertyId, checkIn, checkOut, guests } = req.body || {}

  if (!propertyId || !checkIn || !checkOut || !guests) {
    return res.status(400).json({ error: 'Informations de réservation incomplètes.' })
  }

  const propResult = await query('SELECT * FROM properties WHERE id = $1', [propertyId])
  const property = propResult.rows[0]
  if (!property) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }

  const nights = nightsBetween(checkIn, checkOut)
  if (!Number.isFinite(nights) || nights <= 0) {
    return res.status(400).json({ error: 'Dates de séjour invalides.' })
  }
  if (Number(guests) > property.guests) {
    return res.status(400).json({ error: `Ce logement accueille au maximum ${property.guests} voyageurs.` })
  }

  // Empêche le double-booking : on refuse la réservation si des dates
  // demandées chevauchent une réservation existante (non annulée) sur le
  // même hébergement. La disponibilité est donc garantie automatiquement.
  const overlap = await query(
    `SELECT id FROM bookings
     WHERE property_id = $1
       AND status != 'cancelled'
       AND check_in < $2
       AND check_out > $3
     LIMIT 1`,
    [propertyId, checkOut, checkIn]
  )
  if (overlap.rows[0]) {
    return res.status(409).json({ error: 'Ces dates ne sont plus disponibles pour cet hébergement.' })
  }

  // Le montant est TOUJOURS recalculé côté serveur à partir du prix réel de l'hébergement.
  const subtotal = Math.round(property.price * nights)
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE)
  const total = subtotal + serviceFee

  const id = randomUUID()
  await query(
    `INSERT INTO bookings
       (id, user_id, property_id, check_in, check_out, guests, subtotal, service_fee, total, status, payment_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', 'unpaid')`,
    [id, req.user.id, propertyId, checkIn, checkOut, Number(guests), subtotal, serviceFee, total]
  )

  const result = await query(SELECT_MINE, [req.user.id])
  const row = result.rows.find((b) => b.id === id)
  res.status(201).json({ booking: toBookingResponse(row) })
})

// Annulation par le voyageur lui-même, "selon les conditions" : la
// réservation doit lui appartenir, ne pas être déjà annulée, et l'arrivée
// doit être à plus de 24h (au-delà, l'annulation doit passer par le
// support). Si un paiement avait déjà été effectué, on marque le
// remboursement comme "à traiter" plutôt que de le simuler automatiquement.
router.post('/:id/cancel', async (req, res) => {
  const result = await query('SELECT * FROM bookings WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.user.id
  ])
  const booking = result.rows[0]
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

  const refundStatus = booking.payment_status === 'paid' ? 'requested' : booking.refund_status
  await query(
    `UPDATE bookings SET status = 'cancelled', refund_status = $1 WHERE id = $2`,
    [refundStatus, req.params.id]
  )

  const updated = await query(SELECT_MINE, [req.user.id])
  const row = updated.rows.find((b) => b.id === req.params.id)
  res.json({ booking: toBookingResponse(row) })
})

export default router
