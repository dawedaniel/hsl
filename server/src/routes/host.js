import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth, requireRole('host', 'admin'))

async function attachLists(row) {
  const [images, amenities, rules] = await Promise.all([
    query('SELECT url FROM property_images WHERE property_id = $1 ORDER BY position ASC', [row.id]),
    query('SELECT name FROM property_amenities WHERE property_id = $1', [row.id]),
    query('SELECT rule FROM property_rules WHERE property_id = $1', [row.id])
  ])
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    location: row.location,
    price: row.price,
    rating: row.rating,
    reviewCount: row.review_count,
    guests: row.guests,
    bedrooms: row.bedrooms,
    beds: row.beds,
    bathrooms: row.bathrooms,
    featured: !!row.featured,
    rentalType: row.rental_type,
    isPublished: !!row.is_published,
    instantBook: !!row.instant_book,
    images: images.rows.map((r) => r.url),
    amenities: amenities.rows.map((r) => r.name),
    rules: rules.rows.map((r) => r.rule)
  }
}

function validatePropertyInput(body) {
  const required = ['title', 'description', 'type', 'location', 'price', 'guests', 'bedrooms', 'beds', 'bathrooms']
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      return `Le champ "${field}" est requis.`
    }
  }
  if (Number(body.price) <= 0) return 'Le prix doit être supérieur à 0.'
  if (Number(body.guests) <= 0) return 'Le nombre de voyageurs doit être supérieur à 0.'
  return null
}

async function replaceLists(propertyId, { images, amenities, rules }) {
  await query('DELETE FROM property_images WHERE property_id = $1', [propertyId])
  await query('DELETE FROM property_amenities WHERE property_id = $1', [propertyId])
  await query('DELETE FROM property_rules WHERE property_id = $1', [propertyId])

  const imageList = Array.isArray(images) ? images.filter(Boolean) : []
  const amenityList = Array.isArray(amenities) ? amenities.filter(Boolean) : []
  const ruleList = Array.isArray(rules) ? rules.filter(Boolean) : []

  for (let i = 0; i < imageList.length; i++) {
    await query('INSERT INTO property_images (property_id, url, position) VALUES ($1, $2, $3)', [
      propertyId,
      imageList[i],
      i
    ])
  }
  for (const name of amenityList) {
    await query('INSERT INTO property_amenities (property_id, name) VALUES ($1, $2)', [propertyId, name])
  }
  for (const rule of ruleList) {
    await query('INSERT INTO property_rules (property_id, rule) VALUES ($1, $2)', [propertyId, rule])
  }
}

router.get('/properties', async (req, res) => {
  const result = await query(
    'SELECT * FROM properties WHERE host_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  )
  const properties = await Promise.all(result.rows.map(attachLists))
  res.json({ properties })
})

router.post('/properties', async (req, res) => {
  const body = req.body || {}
  const error = validatePropertyInput(body)
  if (error) return res.status(400).json({ error })

  const id = randomUUID()
  const rentalType = ['short_term', 'long_term', 'both'].includes(body.rentalType) ? body.rentalType : 'both'
  const instantBook = body.instantBook !== false
  // Toute nouvelle annonce part non publiée : elle doit être vérifiée et
  // validée par un administrateur avant d'apparaître sur le site public.
  await query(
    `INSERT INTO properties
       (id, title, description, type, location, price, guests, bedrooms, beds, bathrooms, rental_type, is_published, instant_book, host_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      id,
      body.title,
      body.description,
      body.type,
      body.location,
      Number(body.price),
      Number(body.guests),
      Number(body.bedrooms),
      Number(body.beds),
      Number(body.bathrooms),
      rentalType,
      false,
      instantBook,
      req.user.id
    ]
  )
  await replaceLists(id, body)

  const result = await query('SELECT * FROM properties WHERE id = $1', [id])
  res.status(201).json({ property: await attachLists(result.rows[0]) })
})

router.put('/properties/:id', async (req, res) => {
  const existing = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  const property = existing.rows[0]
  if (!property) return res.status(404).json({ error: 'Hébergement introuvable.' })
  if (property.host_id !== req.user.id && req.user.account_type !== 'admin') {
    return res.status(403).json({ error: "Vous ne pouvez modifier que vos propres annonces." })
  }

  const body = req.body || {}
  const error = validatePropertyInput(body)
  if (error) return res.status(400).json({ error })

  const rentalType = ['short_term', 'long_term', 'both'].includes(body.rentalType) ? body.rentalType : 'both'
  const instantBook = body.instantBook !== false
  await query(
    `UPDATE properties
     SET title = $1, description = $2, type = $3, location = $4, price = $5,
         guests = $6, bedrooms = $7, beds = $8, bathrooms = $9, rental_type = $10, instant_book = $11
     WHERE id = $12`,
    [
      body.title,
      body.description,
      body.type,
      body.location,
      Number(body.price),
      Number(body.guests),
      Number(body.bedrooms),
      Number(body.beds),
      Number(body.bathrooms),
      rentalType,
      instantBook,
      req.params.id
    ]
  )
  await replaceLists(req.params.id, body)

  const result = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  res.json({ property: await attachLists(result.rows[0]) })
})

router.delete('/properties/:id', async (req, res) => {
  const existing = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  const property = existing.rows[0]
  if (!property) return res.status(404).json({ error: 'Hébergement introuvable.' })
  if (property.host_id !== req.user.id && req.user.account_type !== 'admin') {
    return res.status(403).json({ error: 'Vous ne pouvez supprimer que vos propres annonces.' })
  }

  await query('DELETE FROM properties WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

// --- Calendrier de disponibilités (dates bloquées manuellement) ---------
async function assertOwnsProperty(req, propertyId) {
  const result = await query('SELECT host_id FROM properties WHERE id = $1', [propertyId])
  const property = result.rows[0]
  if (!property) return 'Hébergement introuvable.'
  if (property.host_id !== req.user.id && req.user.account_type !== 'admin') {
    return "Vous ne gérez pas cet hébergement."
  }
  return null
}

router.get('/properties/:id/blocked-dates', async (req, res) => {
  const error = await assertOwnsProperty(req, req.params.id)
  if (error) return res.status(404).json({ error })

  const result = await query(
    'SELECT * FROM property_blocked_dates WHERE property_id = $1 ORDER BY start_date ASC',
    [req.params.id]
  )
  res.json({
    blockedDates: result.rows.map((row) => ({
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date
    }))
  })
})

router.post('/properties/:id/blocked-dates', async (req, res) => {
  const error = await assertOwnsProperty(req, req.params.id)
  if (error) return res.status(404).json({ error })

  const { startDate, endDate } = req.body || {}
  if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
    return res.status(400).json({ error: 'Période invalide.' })
  }

  const id = randomUUID()
  await query(
    'INSERT INTO property_blocked_dates (id, property_id, start_date, end_date) VALUES ($1, $2, $3, $4)',
    [id, req.params.id, startDate, endDate]
  )
  res.status(201).json({ blockedDate: { id, startDate, endDate } })
})

router.delete('/properties/:id/blocked-dates/:blockedId', async (req, res) => {
  const error = await assertOwnsProperty(req, req.params.id)
  if (error) return res.status(404).json({ error })

  await query('DELETE FROM property_blocked_dates WHERE id = $1 AND property_id = $2', [
    req.params.blockedId,
    req.params.id
  ])
  res.json({ success: true })
})

// --- Messagerie avec les voyageurs ---------------------------------------
// Liste des fils de discussion (un par hébergement + voyageur), avec le
// dernier message, pour l'inbox de l'hôte.
router.get('/messages', async (req, res) => {
  const result = await query(
    `SELECT DISTINCT ON (m.property_id, m.traveler_id)
            m.property_id, m.traveler_id, m.body, m.sender_id, m.created_at,
            p.title AS property_title, u.first_name, u.last_name
     FROM messages m
     JOIN properties p ON p.id = m.property_id
     JOIN users u ON u.id = m.traveler_id
     WHERE p.host_id = $1
     ORDER BY m.property_id, m.traveler_id, m.created_at DESC`,
    [req.user.id]
  )
  res.json({
    threads: result.rows
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((row) => ({
        propertyId: row.property_id,
        propertyTitle: row.property_title,
        travelerId: row.traveler_id,
        travelerName: `${row.first_name} ${row.last_name}`,
        lastMessage: row.body,
        lastSenderId: row.sender_id,
        lastMessageAt: row.created_at
      }))
  })
})

router.get('/messages/:propertyId/:travelerId', async (req, res) => {
  const error = await assertOwnsProperty(req, req.params.propertyId)
  if (error) return res.status(404).json({ error })

  const result = await query(
    `SELECT * FROM messages WHERE property_id = $1 AND traveler_id = $2 ORDER BY created_at ASC`,
    [req.params.propertyId, req.params.travelerId]
  )
  res.json({
    messages: result.rows.map((row) => ({
      id: row.id,
      senderId: row.sender_id,
      body: row.body,
      createdAt: row.created_at
    }))
  })
})

router.post('/messages/:propertyId/:travelerId', async (req, res) => {
  const error = await assertOwnsProperty(req, req.params.propertyId)
  if (error) return res.status(404).json({ error })

  const { body } = req.body || {}
  if (!body || !body.trim()) {
    return res.status(400).json({ error: 'Message vide.' })
  }

  const id = randomUUID()
  await query(
    'INSERT INTO messages (id, property_id, traveler_id, sender_id, body) VALUES ($1, $2, $3, $4, $5)',
    [id, req.params.propertyId, req.params.travelerId, req.user.id, body.trim()]
  )
  res.status(201).json({ message: { id, senderId: req.user.id, body: body.trim(), createdAt: new Date().toISOString() } })
})

router.get('/bookings', async (req, res) => {
  const result = await query(
    `SELECT b.*, p.title AS property_title,
            u.first_name AS traveler_first_name, u.last_name AS traveler_last_name, u.email AS traveler_email
     FROM bookings b
     JOIN properties p ON p.id = b.property_id
     JOIN users u ON u.id = b.user_id
     WHERE p.host_id = $1
     ORDER BY b.created_at DESC`,
    [req.user.id]
  )
  res.json({
    bookings: result.rows.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      propertyTitle: row.property_title,
      travelerName: `${row.traveler_first_name} ${row.traveler_last_name}`,
      travelerEmail: row.traveler_email,
      checkIn: row.check_in,
      checkOut: row.check_out,
      guests: row.guests,
      total: row.total,
      status: row.status,
      paymentStatus: row.payment_status,
      createdAt: row.created_at
    }))
  })
})

router.patch('/bookings/:id', async (req, res) => {
  const { status } = req.body || {}
  if (!['confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Statut invalide.' })
  }

  const result = await query(
    `SELECT b.id FROM bookings b
     JOIN properties p ON p.id = b.property_id
     WHERE b.id = $1 AND p.host_id = $2`,
    [req.params.id, req.user.id]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Réservation introuvable.' })
  }

  await query('UPDATE bookings SET status = $1 WHERE id = $2', [status, req.params.id])
  res.json({ success: true })
})

// Revenus de l'hôte : total encaissé (réservations payées), commission
// HomeSweetLoc, net lui revenant, et montant encore disponible pour un
// versement (net - déjà versé - déjà demandé).
async function computeEarnings(hostId) {
  const [grossResult, settingsResult, paidOutResult, requestedResult] = await Promise.all([
    query(
      `SELECT COALESCE(SUM(b.total), 0)::int AS gross
       FROM bookings b
       JOIN properties p ON p.id = b.property_id
       WHERE p.host_id = $1 AND b.payment_status = 'paid'`,
      [hostId]
    ),
    query('SELECT commission_rate FROM platform_settings WHERE id = 1'),
    query(`SELECT COALESCE(SUM(amount), 0)::int AS total FROM payouts WHERE host_id = $1 AND status = 'paid'`, [hostId]),
    query(`SELECT COALESCE(SUM(amount), 0)::int AS total FROM payouts WHERE host_id = $1 AND status = 'requested'`, [hostId]),
  ])

  const grossRevenue = grossResult.rows[0].gross
  const commissionRate = Number(settingsResult.rows[0]?.commission_rate ?? 10)
  const commissionAmount = Math.round(grossRevenue * (commissionRate / 100))
  const netRevenue = grossRevenue - commissionAmount
  const totalPaidOut = paidOutResult.rows[0].total
  const totalRequested = requestedResult.rows[0].total
  const availableForPayout = Math.max(0, netRevenue - totalPaidOut - totalRequested)

  return { grossRevenue, commissionRate, commissionAmount, netRevenue, totalPaidOut, totalRequested, availableForPayout }
}

router.get('/earnings', async (req, res) => {
  res.json(await computeEarnings(req.user.id))
})

router.get('/payouts', async (req, res) => {
  const result = await query(
    'SELECT * FROM payouts WHERE host_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  )
  res.json({
    payouts: result.rows.map((row) => ({
      id: row.id,
      amount: row.amount,
      status: row.status,
      createdAt: row.created_at,
      processedAt: row.processed_at
    }))
  })
})

router.post('/payouts', async (req, res) => {
  const amount = Number(req.body?.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Montant invalide.' })
  }

  const earnings = await computeEarnings(req.user.id)
  if (amount > earnings.availableForPayout) {
    return res.status(400).json({
      error: `Montant disponible pour un versement : ${earnings.availableForPayout}€.`
    })
  }

  const id = randomUUID()
  await query(
    `INSERT INTO payouts (id, host_id, amount, status) VALUES ($1, $2, $3, 'requested')`,
    [id, req.user.id, Math.round(amount)]
  )

  const result = await query('SELECT * FROM payouts WHERE id = $1', [id])
  const row = result.rows[0]
  res.status(201).json({
    payout: { id: row.id, amount: row.amount, status: row.status, createdAt: row.created_at, processedAt: row.processed_at }
  })
})

export default router
