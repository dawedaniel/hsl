import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { hashApiKey } from './host.js'
import { buildIcs } from '../ical.js'

// API de connectivité pour les channel managers. Authentification par clé
// d'API (créée dans l'extranet > Connectivité), envoyée dans l'en-tête
// "X-API-Key". Une clé donne accès aux établissements de son propriétaire.
export const channelRouter = Router()

channelRouter.use(async (req, res, next) => {
  const key = req.headers['x-api-key']
  if (!key || typeof key !== 'string') {
    return res.status(401).json({ error: 'Clé API manquante (en-tête X-API-Key).' })
  }
  const result = await query('SELECT * FROM host_api_keys WHERE key_hash = $1', [hashApiKey(key)])
  const apiKey = result.rows[0]
  if (!apiKey) return res.status(401).json({ error: 'Clé API invalide.' })
  await query('UPDATE host_api_keys SET last_used_at = now() WHERE id = $1', [apiKey.id])
  req.hostId = apiKey.host_id
  next()
})

async function ownedProperty(req, res) {
  const result = await query('SELECT * FROM properties WHERE id = $1 AND host_id = $2', [req.params.id, req.hostId])
  if (!result.rows[0]) {
    res.status(404).json({ error: 'Hébergement introuvable.' })
    return null
  }
  return result.rows[0]
}

channelRouter.get('/properties', async (req, res) => {
  const result = await query(
    'SELECT id, title, location, price, guests, instant_book, is_published FROM properties WHERE host_id = $1 ORDER BY created_at',
    [req.hostId]
  )
  res.json({
    properties: result.rows.map((r) => ({
      id: r.id, title: r.title, location: r.location, price: r.price, maxGuests: r.guests,
      instantBook: !!r.instant_book, isPublished: !!r.is_published
    }))
  })
})

// Disponibilités : réservations + périodes bloquées sur une plage de dates.
channelRouter.get('/properties/:id/availability', async (req, res) => {
  const property = await ownedProperty(req, res)
  if (!property) return
  const from = req.query.from || new Date().toISOString().slice(0, 10)
  const to = req.query.to || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
  const [bookings, blocked] = await Promise.all([
    query(
      `SELECT id, check_in, check_out, status FROM bookings
       WHERE property_id = $1 AND status != 'cancelled' AND check_in < $3 AND check_out > $2 ORDER BY check_in`,
      [property.id, from, to]
    ),
    query(
      `SELECT id, start_date, end_date, source FROM property_blocked_dates
       WHERE property_id = $1 AND start_date < $3 AND end_date > $2 ORDER BY start_date`,
      [property.id, from, to]
    )
  ])
  res.json({
    propertyId: property.id,
    price: property.price,
    from,
    to,
    bookings: bookings.rows.map((b) => ({ id: b.id, checkIn: b.check_in, checkOut: b.check_out, status: b.status })),
    blockedDates: blocked.rows.map((b) => ({ id: b.id, startDate: b.start_date, endDate: b.end_date, source: b.source }))
  })
})

channelRouter.put('/properties/:id/rates', async (req, res) => {
  const property = await ownedProperty(req, res)
  if (!property) return
  const price = Math.round(Number(req.body?.price))
  if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ error: 'Prix invalide.' })
  await query('UPDATE properties SET price = $1 WHERE id = $2', [price, property.id])
  res.json({ propertyId: property.id, price })
})

channelRouter.post('/properties/:id/blocked-dates', async (req, res) => {
  const property = await ownedProperty(req, res)
  if (!property) return
  const { startDate, endDate } = req.body || {}
  if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
    return res.status(400).json({ error: 'Période invalide.' })
  }
  const id = randomUUID()
  await query(
    `INSERT INTO property_blocked_dates (id, property_id, start_date, end_date, source) VALUES ($1, $2, $3, $4, 'channel')`,
    [id, property.id, startDate, endDate]
  )
  res.status(201).json({ blockedDate: { id, startDate, endDate } })
})

channelRouter.delete('/properties/:id/blocked-dates/:blockedId', async (req, res) => {
  const property = await ownedProperty(req, res)
  if (!property) return
  await query('DELETE FROM property_blocked_dates WHERE id = $1 AND property_id = $2', [req.params.blockedId, property.id])
  res.json({ success: true })
})

channelRouter.get('/bookings', async (req, res) => {
  const result = await query(
    `SELECT b.*, p.title FROM bookings b JOIN properties p ON p.id = b.property_id
     WHERE p.host_id = $1 ORDER BY b.created_at DESC LIMIT 500`,
    [req.hostId]
  )
  res.json({
    bookings: result.rows.map((b) => ({
      id: b.id, reference: b.reference, propertyId: b.property_id, propertyTitle: b.title,
      checkIn: b.check_in, checkOut: b.check_out, guests: b.guests, total: b.total,
      status: b.status, paymentStatus: b.payment_status, ratePlan: b.rate_plan, createdAt: b.created_at
    }))
  })
})

// Export iCal public, protégé par un jeton propre à chaque hébergement.
export const icalRouter = Router()

icalRouter.get('/:file', async (req, res) => {
  const propertyId = req.params.file.replace(/\.ics$/, '')
  const result = await query('SELECT ical_token FROM properties WHERE id = $1', [propertyId])
  const row = result.rows[0]
  if (!row || !row.ical_token || req.query.token !== row.ical_token) {
    return res.status(404).send('Calendrier introuvable.')
  }
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.send(await buildIcs(propertyId))
})
