import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js'
import { getLoyalty } from '../loyalty.js'
import { makeReference } from '../pricing.js'
import { simulateProviderCharge, validatePaymentInput } from './payments.js'

const router = Router()

const KINDS = ['flight', 'car', 'taxi', 'attraction']
const REF_PREFIX = { flight: 'VOL', car: 'CAR', taxi: 'TAX', attraction: 'ACT' }

function toOffer(row, loyalty) {
  const loyaltyPercent = loyalty && row.loyalty_eligible ? loyalty.discountPercent : 0
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    company: row.company,
    city: row.city,
    destination: row.destination,
    departTime: row.depart_time,
    arriveTime: row.arrive_time,
    durationMinutes: row.duration_minutes,
    price: row.price,
    memberPrice: loyaltyPercent ? Math.round(row.price * (1 - loyaltyPercent / 100)) : null,
    capacity: row.capacity,
    category: row.category,
    description: row.description,
    image: row.image,
    freeCancellation: !!row.free_cancellation,
    skipTheLine: !!row.skip_the_line,
    flexibleDropoff: !!row.flexible_dropoff,
    loyaltyEligible: !!row.loyalty_eligible,
    rating: row.rating,
    isActive: !!row.is_active
  }
}

// --- Recherche ---------------------------------------------------------------
router.get('/offers', optionalAuth, async (req, res) => {
  const { kind, city, destination, category, freeCancellation, maxPrice, skipTheLine } = req.query
  if (!KINDS.includes(kind)) return res.status(400).json({ error: "Type d'offre invalide." })

  const conditions = ['kind = $1', 'is_active = true']
  const params = [kind]
  const add = (sql, value) => {
    params.push(value)
    conditions.push(sql.replace('?', `$${params.length}`))
  }
  if (city) add('city ILIKE ?', `%${city}%`)
  if (destination) add('destination ILIKE ?', `%${destination}%`)
  if (category) add('category ILIKE ?', `%${category}%`)
  if (maxPrice && Number(maxPrice) > 0) add('price <= ?', Number(maxPrice))
  if (freeCancellation === 'true') conditions.push('free_cancellation = true')
  if (skipTheLine === 'true') conditions.push('skip_the_line = true')

  const result = await query(`SELECT * FROM travel_offers WHERE ${conditions.join(' AND ')} ORDER BY price ASC`, params)
  const loyalty = req.user ? await getLoyalty(req.user.id) : null
  res.json({ offers: result.rows.map((r) => toOffer(r, loyalty)) })
})

// Villes disponibles (listes déroulantes de recherche).
router.get('/places', async (req, res) => {
  const { kind } = req.query
  if (!KINDS.includes(kind)) return res.status(400).json({ error: "Type d'offre invalide." })
  const result = await query(
    `SELECT DISTINCT city AS place FROM travel_offers WHERE kind = $1 AND is_active = true
     UNION SELECT DISTINCT destination FROM travel_offers WHERE kind = $1 AND is_active = true AND destination IS NOT NULL
     ORDER BY 1`,
    [kind]
  )
  res.json({ places: result.rows.map((r) => r.place) })
})

// --- Réservations voyage ------------------------------------------------------
function toTravelBooking(row) {
  return {
    id: row.id,
    reference: row.reference,
    kind: row.kind,
    offerId: row.offer_id,
    title: row.title,
    company: row.company,
    city: row.city,
    destination: row.destination,
    departTime: row.depart_time,
    arriveTime: row.arrive_time,
    startDate: row.start_date,
    endDate: row.end_date,
    quantity: row.quantity,
    pickupLocation: row.pickup_location,
    dropoffLocation: row.dropoff_location,
    details: row.details,
    subtotal: row.subtotal,
    discount: row.discount,
    total: row.total,
    status: row.status,
    paymentStatus: row.payment_status,
    refundStatus: row.refund_status,
    freeCancellation: !!row.free_cancellation,
    createdAt: row.created_at,
    cancelledAt: row.cancelled_at
  }
}

const SELECT_TRAVEL = `
  SELECT tb.*, o.title, o.company, o.city, o.destination, o.depart_time, o.arrive_time, o.free_cancellation
  FROM travel_bookings tb JOIN travel_offers o ON o.id = tb.offer_id
`

router.get('/bookings/mine', requireAuth, async (req, res) => {
  const result = await query(`${SELECT_TRAVEL} WHERE tb.user_id = $1 ORDER BY tb.created_at DESC`, [req.user.id])
  res.json({ bookings: result.rows.map(toTravelBooking) })
})

const daysBetween = (a, b) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)

router.post('/bookings', requireAuth, async (req, res) => {
  const { offerId, startDate, endDate, pickupLocation, dropoffLocation, details, provider, phone, card } = req.body || {}
  const quantity = Math.max(1, Math.round(Number(req.body?.quantity) || 1))

  const offer = (await query('SELECT * FROM travel_offers WHERE id = $1 AND is_active = true', [offerId])).rows[0]
  if (!offer) return res.status(404).json({ error: 'Offre introuvable.' })
  if (!startDate || Number.isNaN(new Date(startDate).getTime())) {
    return res.status(400).json({ error: 'Date requise.' })
  }
  const todayStart = new Date(new Date().toISOString().slice(0, 10)).getTime()
  if (new Date(startDate).getTime() < todayStart) {
    return res.status(400).json({ error: 'La date ne peut pas être dans le passé.' })
  }

  // Prix recalculé côté serveur selon le type d'offre.
  let subtotal
  let finalEnd = null
  if (offer.kind === 'car') {
    const days = endDate ? daysBetween(startDate, endDate) : 0
    if (days <= 0) return res.status(400).json({ error: 'La date de restitution doit être après la date de prise en charge.' })
    subtotal = offer.price * days
    finalEnd = endDate
  } else if (offer.kind === 'taxi') {
    if (quantity > offer.capacity) {
      return res.status(400).json({ error: `Ce véhicule accepte au maximum ${offer.capacity} passagers.` })
    }
    subtotal = offer.price
  } else {
    if (quantity > 9) return res.status(400).json({ error: 'Maximum 9 voyageurs/billets par réservation.' })
    subtotal = offer.price * quantity
  }

  let discount = 0
  if (offer.loyalty_eligible) {
    const loyalty = await getLoyalty(req.user.id)
    discount = Math.round(subtotal * (loyalty.discountPercent / 100))
  }
  const total = subtotal - discount

  const paymentError = validatePaymentInput({ provider, phone, card })
  if (paymentError) return res.status(400).json({ error: paymentError })
  const outcome = simulateProviderCharge({ provider, phone, card })
  if (!outcome.success) {
    return res.status(402).json({ error: outcome.reason || 'Le paiement a échoué.' })
  }

  const id = randomUUID()
  await query(
    `INSERT INTO travel_bookings
       (id, user_id, offer_id, kind, start_date, end_date, quantity, pickup_location, dropoff_location, details,
        subtotal, discount, total, status, payment_status, payment_provider, reference)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'confirmed','paid',$14,$15)`,
    [
      id, req.user.id, offer.id, offer.kind, startDate, finalEnd, quantity,
      (pickupLocation || '').trim() || null, (dropoffLocation || '').trim() || null, (details || '').trim() || null,
      subtotal, discount, total, provider, makeReference(REF_PREFIX[offer.kind])
    ]
  )
  const result = await query(`${SELECT_TRAVEL} WHERE tb.id = $1`, [id])
  res.status(201).json({ booking: toTravelBooking(result.rows[0]) })
})

router.post('/bookings/:id/cancel', requireAuth, async (req, res) => {
  const result = await query(`${SELECT_TRAVEL} WHERE tb.id = $1 AND tb.user_id = $2`, [req.params.id, req.user.id])
  const booking = result.rows[0]
  if (!booking) return res.status(404).json({ error: 'Réservation introuvable.' })
  if (booking.status === 'cancelled') return res.status(400).json({ error: 'Cette réservation est déjà annulée.' })
  const hours = (new Date(booking.start_date).getTime() - Date.now()) / 3600000
  if (hours < 24) {
    return res.status(400).json({ error: 'Annulation en ligne impossible à moins de 24h. Contactez le support.' })
  }
  const refund = booking.free_cancellation && booking.payment_status === 'paid' ? 'requested' : 'none'
  await query(
    `UPDATE travel_bookings SET status = 'cancelled', refund_status = $1, cancelled_at = now() WHERE id = $2`,
    [refund, booking.id]
  )
  const updated = await query(`${SELECT_TRAVEL} WHERE tb.id = $1`, [booking.id])
  res.json({ booking: toTravelBooking(updated.rows[0]) })
})

// --- Alertes de prix (vols) ---------------------------------------------------
async function lowestFlightPrice(origin, destination) {
  const result = await query(
    `SELECT MIN(price)::int AS price FROM travel_offers
     WHERE kind = 'flight' AND is_active = true AND city ILIKE $1 AND destination ILIKE $2`,
    [origin, destination]
  )
  return result.rows[0]?.price ?? null
}

router.get('/alerts', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM price_alerts WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id])
  const alerts = await Promise.all(
    result.rows.map(async (a) => {
      const currentPrice = await lowestFlightPrice(a.origin, a.destination)
      return {
        id: a.id,
        origin: a.origin,
        destination: a.destination,
        maxPrice: a.max_price,
        currentPrice,
        triggered: currentPrice !== null && currentPrice <= a.max_price,
        createdAt: a.created_at
      }
    })
  )
  res.json({ alerts })
})

router.post('/alerts', requireAuth, async (req, res) => {
  const origin = (req.body?.origin || '').trim()
  const destination = (req.body?.destination || '').trim()
  const maxPrice = Math.round(Number(req.body?.maxPrice))
  if (!origin || !destination) return res.status(400).json({ error: 'Départ et destination requis.' })
  if (!Number.isFinite(maxPrice) || maxPrice <= 0) return res.status(400).json({ error: 'Prix maximum invalide.' })
  const count = await query('SELECT COUNT(*)::int AS c FROM price_alerts WHERE user_id = $1', [req.user.id])
  if (count.rows[0].c >= 20) return res.status(400).json({ error: 'Maximum 20 alertes de prix.' })
  const id = randomUUID()
  await query('INSERT INTO price_alerts (id, user_id, origin, destination, max_price) VALUES ($1, $2, $3, $4, $5)', [
    id, req.user.id, origin, destination, maxPrice
  ])
  const currentPrice = await lowestFlightPrice(origin, destination)
  res.status(201).json({
    alert: { id, origin, destination, maxPrice, currentPrice, triggered: currentPrice !== null && currentPrice <= maxPrice }
  })
})

router.delete('/alerts/:id', requireAuth, async (req, res) => {
  await query('DELETE FROM price_alerts WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id])
  res.json({ success: true })
})

// --- Gestion des offres par les partenaires (et l'admin) ---------------------
const manage = Router()
manage.use(requireAuth, requireRole('partner', 'admin'))
manage.use(async (req, res, next) => {
  if (req.user.account_type === 'admin') return next()
  const profile = (await query('SELECT status FROM partner_profiles WHERE id = $1', [req.user.id])).rows[0]
  if (profile?.status !== 'approved') {
    return res.status(403).json({ error: "Votre compte partenaire doit être validé avant de publier des offres." })
  }
  next()
})

function offerInput(body) {
  if (!KINDS.includes(body.kind)) return { error: "Type d'offre invalide." }
  if (!body.title?.trim() || !body.company?.trim() || !body.city?.trim()) return { error: 'Titre, société et ville sont requis.' }
  const price = Math.round(Number(body.price))
  if (!Number.isFinite(price) || price <= 0) return { error: 'Prix invalide.' }
  if (body.kind === 'flight' && !body.destination?.trim()) return { error: 'Destination requise pour un vol.' }
  const num = (v) => (v === '' || v === undefined || v === null ? null : Math.round(Number(v)))
  return {
    value: [
      body.kind, body.title.trim(), body.company.trim(), body.city.trim(), body.destination?.trim() || null,
      body.departTime || null, body.arriveTime || null, num(body.durationMinutes), price,
      Math.max(1, num(body.capacity) || 1), body.category?.trim() || null, body.description?.trim() || null,
      body.image?.trim() || null, body.freeCancellation !== false, !!body.skipTheLine, !!body.flexibleDropoff,
      !!body.loyaltyEligible, body.isActive !== false
    ]
  }
}

manage.get('/offers', async (req, res) => {
  const result =
    req.user.account_type === 'admin'
      ? await query('SELECT * FROM travel_offers ORDER BY kind, created_at DESC')
      : await query('SELECT * FROM travel_offers WHERE provider_id = $1 ORDER BY kind, created_at DESC', [req.user.id])
  res.json({ offers: result.rows.map((r) => toOffer(r, null)) })
})

manage.post('/offers', async (req, res) => {
  const input = offerInput(req.body || {})
  if (input.error) return res.status(400).json({ error: input.error })
  const id = randomUUID()
  await query(
    `INSERT INTO travel_offers
       (kind, title, company, city, destination, depart_time, arrive_time, duration_minutes, price, capacity, category,
        description, image, free_cancellation, skip_the_line, flexible_dropoff, loyalty_eligible, is_active, id, provider_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
    [...input.value, id, req.user.id]
  )
  const row = (await query('SELECT * FROM travel_offers WHERE id = $1', [id])).rows[0]
  res.status(201).json({ offer: toOffer(row, null) })
})

async function editableOffer(req, res) {
  const row = (await query('SELECT * FROM travel_offers WHERE id = $1', [req.params.id])).rows[0]
  if (!row || (req.user.account_type !== 'admin' && row.provider_id !== req.user.id)) {
    res.status(404).json({ error: 'Offre introuvable.' })
    return null
  }
  return row
}

manage.put('/offers/:id', async (req, res) => {
  if (!(await editableOffer(req, res))) return
  const input = offerInput(req.body || {})
  if (input.error) return res.status(400).json({ error: input.error })
  await query(
    `UPDATE travel_offers SET kind=$1, title=$2, company=$3, city=$4, destination=$5, depart_time=$6, arrive_time=$7,
       duration_minutes=$8, price=$9, capacity=$10, category=$11, description=$12, image=$13, free_cancellation=$14,
       skip_the_line=$15, flexible_dropoff=$16, loyalty_eligible=$17, is_active=$18
     WHERE id = $19`,
    [...input.value, req.params.id]
  )
  const row = (await query('SELECT * FROM travel_offers WHERE id = $1', [req.params.id])).rows[0]
  res.json({ offer: toOffer(row, null) })
})

manage.delete('/offers/:id', async (req, res) => {
  if (!(await editableOffer(req, res))) return
  await query('UPDATE travel_offers SET is_active = false WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

router.use('/manage', manage)

export default router
