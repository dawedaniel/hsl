import { Router } from 'express'
import { randomUUID, randomBytes, createHash } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { syncIcalForProperty } from '../ical.js'

const router = Router()

// --- Droits d'accès ---------------------------------------------------------
// Un compte hôte/admin gère ses propres établissements avec tous les droits.
// Un membre d'équipe (ajouté par un propriétaire) n'accède qu'aux
// établissements de ce propriétaire, et seulement pour les droits accordés.
export const TEAM_PERMISSIONS = ['bookings', 'rates', 'property', 'promotions', 'notifications']

const isOwnerRole = (req) => ['host', 'admin'].includes(req.user.account_type)

router.use(requireAuth)
router.use(async (req, res, next) => {
  const teams = await query(
    `SELECT t.owner_id, t.permissions, u.first_name, u.last_name
     FROM host_team_members t JOIN users u ON u.id = t.owner_id
     WHERE t.member_id = $1`,
    [req.user.id]
  )
  req.teamAccess = teams.rows
  if (!isOwnerRole(req) && teams.rows.length === 0) {
    return res.status(403).json({ error: 'Accès refusé : droits insuffisants.' })
  }
  next()
})

function ownerOnly(req, res, next) {
  if (!isOwnerRole(req)) {
    return res.status(403).json({ error: 'Réservé au propriétaire du compte.' })
  }
  next()
}

// Identifiants des propriétaires dont l'utilisateur peut voir les
// établissements pour un droit donné (null = n'importe quel droit).
function hostIdsFor(req, perm) {
  const ids = isOwnerRole(req) ? [req.user.id] : []
  for (const t of req.teamAccess) {
    if (!perm || t.permissions.includes(perm)) ids.push(t.owner_id)
  }
  return ids
}

function permissionsOn(req, property) {
  if (req.user.account_type === 'admin') return [...TEAM_PERMISSIONS]
  if (property.host_id === req.user.id && isOwnerRole(req)) return [...TEAM_PERMISSIONS]
  const team = req.teamAccess.find((t) => t.owner_id === property.host_id)
  return team ? team.permissions : []
}

// Renvoie null si l'utilisateur a le droit demandé sur l'établissement,
// sinon un message d'erreur.
async function canManage(req, propertyId, perm) {
  const result = await query('SELECT * FROM properties WHERE id = $1', [propertyId])
  const property = result.rows[0]
  if (!property) return 'Hébergement introuvable.'
  if (!permissionsOn(req, property).includes(perm)) return "Vous n'avez pas les droits nécessaires sur cet hébergement."
  return null
}

router.get('/access', (req, res) => {
  res.json({
    isOwner: isOwnerRole(req),
    permissions: TEAM_PERMISSIONS,
    teams: req.teamAccess.map((t) => ({
      ownerId: t.owner_id,
      ownerName: `${t.first_name} ${t.last_name}`,
      permissions: t.permissions
    }))
  })
})

// --- Établissements ---------------------------------------------------------
async function attachLists(row, req) {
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
    freeCancellation: !!row.free_cancellation,
    nonRefundableDiscount: row.non_refundable_discount || 0,
    loyaltyEligible: !!row.loyalty_eligible,
    breakfastPerk: !!row.breakfast_perk,
    latitude: row.latitude,
    longitude: row.longitude,
    languages: row.languages || [],
    paymentMethods: row.payment_methods || [],
    icalImportUrl: row.ical_import_url || '',
    images: images.rows.map((r) => r.url),
    amenities: amenities.rows.map((r) => r.name),
    rules: rules.rows.map((r) => r.rule),
    ownerId: row.host_id,
    isOwn: row.host_id === req.user.id,
    permissions: permissionsOn(req, row)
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
  const nrd = Number(body.nonRefundableDiscount ?? 0)
  if (!Number.isFinite(nrd) || nrd < 0 || nrd > 50) return 'La remise du tarif non remboursable doit être entre 0 et 50 %.'
  return null
}

const PAYMENT_METHODS = ['mtn_momo', 'orange_money', 'card', 'cash']

// Champs optionnels ajoutés (conditions, plans tarifaires, langues...). Si
// un champ est absent de la requête, on conserve la valeur actuelle.
function optionalFields(body, current = {}) {
  const pick = (key, fallback) => (body[key] !== undefined ? body[key] : fallback)
  const toNum = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
  const languages = pick('languages', current.languages ?? [])
  const paymentMethods = pick('paymentMethods', current.payment_methods ?? [])
  return {
    freeCancellation: pick('freeCancellation', current.free_cancellation ?? true) !== false,
    nonRefundableDiscount: Math.round(Number(pick('nonRefundableDiscount', current.non_refundable_discount ?? 0)) || 0),
    loyaltyEligible: !!pick('loyaltyEligible', current.loyalty_eligible ?? false),
    breakfastPerk: !!pick('breakfastPerk', current.breakfast_perk ?? false),
    latitude: toNum(pick('latitude', current.latitude ?? null)),
    longitude: toNum(pick('longitude', current.longitude ?? null)),
    languages: Array.isArray(languages) ? languages.map(String).filter(Boolean) : [],
    paymentMethods: Array.isArray(paymentMethods) ? paymentMethods.filter((m) => PAYMENT_METHODS.includes(m)) : [],
    icalImportUrl: (pick('icalImportUrl', current.ical_import_url ?? '') || '').trim() || null
  }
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
    'SELECT * FROM properties WHERE host_id = ANY($1) ORDER BY created_at DESC',
    [hostIdsFor(req, null)]
  )
  const properties = await Promise.all(result.rows.map((row) => attachLists(row, req)))
  res.json({ properties })
})

router.post('/properties', ownerOnly, async (req, res) => {
  const body = req.body || {}
  const error = validatePropertyInput(body)
  if (error) return res.status(400).json({ error })

  const id = randomUUID()
  const rentalType = ['short_term', 'long_term', 'both'].includes(body.rentalType) ? body.rentalType : 'both'
  const instantBook = body.instantBook !== false
  const extra = optionalFields(body)
  // Toute nouvelle annonce part non publiée : elle doit être vérifiée et
  // validée par un administrateur avant d'apparaître sur le site public.
  await query(
    `INSERT INTO properties
       (id, title, description, type, location, price, guests, bedrooms, beds, bathrooms, rental_type, is_published, instant_book, host_id,
        free_cancellation, non_refundable_discount, loyalty_eligible, breakfast_perk, latitude, longitude, languages, payment_methods,
        ical_import_url, ical_token)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)`,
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
      req.user.id,
      extra.freeCancellation,
      extra.nonRefundableDiscount,
      extra.loyaltyEligible,
      extra.breakfastPerk,
      extra.latitude,
      extra.longitude,
      extra.languages,
      extra.paymentMethods,
      extra.icalImportUrl,
      randomBytes(16).toString('hex')
    ]
  )
  await replaceLists(id, body)

  const result = await query('SELECT * FROM properties WHERE id = $1', [id])
  res.status(201).json({ property: await attachLists(result.rows[0], req) })
})

// Modification en masse (extranet de groupe) : prix (fixe ou en %),
// réservation instantanée, annulation gratuite, tarif non remboursable,
// participation au programme de fidélité. Nécessite le droit "tarifs".
router.patch('/properties/bulk', async (req, res) => {
  const { ids, changes } = req.body || {}
  if (!Array.isArray(ids) || ids.length === 0 || !changes || typeof changes !== 'object') {
    return res.status(400).json({ error: 'Sélection ou modifications manquantes.' })
  }

  let updated = 0
  const skipped = []
  for (const id of ids) {
    const error = await canManage(req, id, 'rates')
    if (error) {
      skipped.push(id)
      continue
    }
    const current = (await query('SELECT * FROM properties WHERE id = $1', [id])).rows[0]
    let price = current.price
    if (changes.priceMode === 'set' && Number(changes.priceValue) > 0) {
      price = Math.round(Number(changes.priceValue))
    } else if (changes.priceMode === 'percent' && Number.isFinite(Number(changes.priceValue))) {
      price = Math.max(1, Math.round(current.price * (1 + Number(changes.priceValue) / 100)))
    }
    const nrd =
      changes.nonRefundableDiscount !== undefined && changes.nonRefundableDiscount !== ''
        ? Math.min(50, Math.max(0, Math.round(Number(changes.nonRefundableDiscount) || 0)))
        : current.non_refundable_discount
    await query(
      `UPDATE properties SET price = $1, instant_book = $2, free_cancellation = $3, non_refundable_discount = $4, loyalty_eligible = $5
       WHERE id = $6`,
      [
        price,
        typeof changes.instantBook === 'boolean' ? changes.instantBook : current.instant_book,
        typeof changes.freeCancellation === 'boolean' ? changes.freeCancellation : current.free_cancellation,
        nrd,
        typeof changes.loyaltyEligible === 'boolean' ? changes.loyaltyEligible : current.loyalty_eligible,
        id
      ]
    )
    updated++
  }
  res.json({ updated, skipped })
})

router.put('/properties/:id', async (req, res) => {
  const existing = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  const property = existing.rows[0]
  if (!property) return res.status(404).json({ error: 'Hébergement introuvable.' })
  const perms = permissionsOn(req, property)
  if (!perms.includes('property')) {
    return res.status(403).json({ error: "Vous ne pouvez modifier que vos propres annonces." })
  }

  const body = req.body || {}
  const error = validatePropertyInput(body)
  if (error) return res.status(400).json({ error })
  if (Number(body.price) !== property.price && !perms.includes('rates')) {
    return res.status(403).json({ error: "Vous n'avez pas le droit de modifier les tarifs." })
  }

  const rentalType = ['short_term', 'long_term', 'both'].includes(body.rentalType) ? body.rentalType : 'both'
  const instantBook = body.instantBook !== false
  const extra = optionalFields(body, property)
  await query(
    `UPDATE properties
     SET title = $1, description = $2, type = $3, location = $4, price = $5,
         guests = $6, bedrooms = $7, beds = $8, bathrooms = $9, rental_type = $10, instant_book = $11,
         free_cancellation = $12, non_refundable_discount = $13, loyalty_eligible = $14, breakfast_perk = $15,
         latitude = $16, longitude = $17, languages = $18, payment_methods = $19, ical_import_url = $20
     WHERE id = $21`,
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
      extra.freeCancellation,
      extra.nonRefundableDiscount,
      extra.loyaltyEligible,
      extra.breakfastPerk,
      extra.latitude,
      extra.longitude,
      extra.languages,
      extra.paymentMethods,
      extra.icalImportUrl,
      req.params.id
    ]
  )
  await replaceLists(req.params.id, body)

  const result = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  res.json({ property: await attachLists(result.rows[0], req) })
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
router.get('/properties/:id/blocked-dates', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
  if (error) return res.status(404).json({ error })

  const result = await query(
    'SELECT * FROM property_blocked_dates WHERE property_id = $1 ORDER BY start_date ASC',
    [req.params.id]
  )
  res.json({
    blockedDates: result.rows.map((row) => ({
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date,
      source: row.source
    }))
  })
})

router.post('/properties/:id/blocked-dates', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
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
  res.status(201).json({ blockedDate: { id, startDate, endDate, source: 'manual' } })
})

router.delete('/properties/:id/blocked-dates/:blockedId', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
  if (error) return res.status(404).json({ error })

  await query('DELETE FROM property_blocked_dates WHERE id = $1 AND property_id = $2', [
    req.params.blockedId,
    req.params.id
  ])
  res.json({ success: true })
})

// --- Synchronisation du calendrier (iCal) -------------------------------
router.get('/properties/:id/ical', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
  if (error) return res.status(404).json({ error })

  let row = (await query('SELECT * FROM properties WHERE id = $1', [req.params.id])).rows[0]
  if (!row.ical_token) {
    await query('UPDATE properties SET ical_token = $1 WHERE id = $2', [randomBytes(16).toString('hex'), row.id])
    row = (await query('SELECT * FROM properties WHERE id = $1', [req.params.id])).rows[0]
  }
  res.json({
    exportPath: `/api/ical/${row.id}.ics?token=${row.ical_token}`,
    importUrl: row.ical_import_url || '',
    lastSync: row.ical_last_sync
  })
})

router.put('/properties/:id/ical', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
  if (error) return res.status(404).json({ error })
  const importUrl = (req.body?.importUrl || '').trim()
  if (importUrl && !/^https?:\/\//i.test(importUrl)) {
    return res.status(400).json({ error: "L'URL iCal doit commencer par http:// ou https://." })
  }
  await query('UPDATE properties SET ical_import_url = $1 WHERE id = $2', [importUrl || null, req.params.id])
  res.json({ importUrl })
})

router.post('/properties/:id/ical/sync', async (req, res) => {
  const error = await canManage(req, req.params.id, 'rates')
  if (error) return res.status(404).json({ error })
  try {
    const imported = await syncIcalForProperty(req.params.id)
    res.json({ imported })
  } catch (err) {
    res.status(400).json({ error: err.message || 'Synchronisation impossible.' })
  }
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
     WHERE p.host_id = ANY($1)
     ORDER BY m.property_id, m.traveler_id, m.created_at DESC`,
    [hostIdsFor(req, 'notifications')]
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
  const error = await canManage(req, req.params.propertyId, 'notifications')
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
  const error = await canManage(req, req.params.propertyId, 'notifications')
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

// --- Réservations reçues -------------------------------------------------
router.get('/bookings', async (req, res) => {
  const result = await query(
    `SELECT b.*, p.title AS property_title,
            u.first_name AS traveler_first_name, u.last_name AS traveler_last_name, u.email AS traveler_email
     FROM bookings b
     JOIN properties p ON p.id = b.property_id
     JOIN users u ON u.id = b.user_id
     WHERE p.host_id = ANY($1)
     ORDER BY b.created_at DESC`,
    [hostIdsFor(req, 'bookings')]
  )
  res.json({
    bookings: result.rows.map((row) => ({
      id: row.id,
      reference: row.reference || row.id.slice(0, 8).toUpperCase(),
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
      ratePlan: row.rate_plan || 'flexible',
      perks: row.perks || [],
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
     WHERE b.id = $1 AND p.host_id = ANY($2)`,
    [req.params.id, hostIdsFor(req, 'bookings')]
  )
  if (!result.rows[0]) {
    return res.status(404).json({ error: 'Réservation introuvable.' })
  }

  await query(
    `UPDATE bookings SET status = $1,
       confirmed_at = CASE WHEN $1 = 'confirmed' THEN COALESCE(confirmed_at, now()) ELSE confirmed_at END,
       cancelled_at = CASE WHEN $1 = 'cancelled' THEN now() ELSE cancelled_at END
     WHERE id = $2`,
    [status, req.params.id]
  )
  res.json({ success: true })
})

// --- Promotions / offres / remises ----------------------------------------
function toPromotion(row) {
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyTitle: row.property_title,
    name: row.name,
    discountPercent: row.discount_percent,
    startDate: row.start_date,
    endDate: row.end_date,
    minNights: row.min_nights,
    isActive: !!row.is_active,
    createdAt: row.created_at
  }
}

router.get('/promotions', async (req, res) => {
  const result = await query(
    `SELECT pr.*, p.title AS property_title FROM promotions pr
     JOIN properties p ON p.id = pr.property_id
     WHERE p.host_id = ANY($1)
     ORDER BY pr.created_at DESC`,
    [hostIdsFor(req, 'promotions')]
  )
  res.json({ promotions: result.rows.map(toPromotion) })
})

router.post('/properties/:id/promotions', async (req, res) => {
  const error = await canManage(req, req.params.id, 'promotions')
  if (error) return res.status(404).json({ error })

  const { name, discountPercent, startDate, endDate, minNights } = req.body || {}
  const percent = Math.round(Number(discountPercent))
  if (!name || !name.trim()) return res.status(400).json({ error: 'Nom de la promotion requis.' })
  if (!Number.isFinite(percent) || percent < 1 || percent > 90) {
    return res.status(400).json({ error: 'La remise doit être comprise entre 1 et 90 %.' })
  }
  if (!startDate || !endDate || new Date(endDate) <= new Date(startDate)) {
    return res.status(400).json({ error: 'Période invalide.' })
  }

  const id = randomUUID()
  await query(
    `INSERT INTO promotions (id, property_id, name, discount_percent, start_date, end_date, min_nights)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, req.params.id, name.trim(), percent, startDate, endDate, Math.max(1, Math.round(Number(minNights) || 1))]
  )
  const result = await query(
    `SELECT pr.*, p.title AS property_title FROM promotions pr JOIN properties p ON p.id = pr.property_id WHERE pr.id = $1`,
    [id]
  )
  res.status(201).json({ promotion: toPromotion(result.rows[0]) })
})

async function promotionPropertyId(promotionId) {
  const result = await query('SELECT property_id FROM promotions WHERE id = $1', [promotionId])
  return result.rows[0]?.property_id
}

router.patch('/promotions/:id', async (req, res) => {
  const propertyId = await promotionPropertyId(req.params.id)
  if (!propertyId) return res.status(404).json({ error: 'Promotion introuvable.' })
  const error = await canManage(req, propertyId, 'promotions')
  if (error) return res.status(404).json({ error })
  await query('UPDATE promotions SET is_active = $1 WHERE id = $2', [!!req.body?.isActive, req.params.id])
  res.json({ success: true })
})

router.delete('/promotions/:id', async (req, res) => {
  const propertyId = await promotionPropertyId(req.params.id)
  if (!propertyId) return res.status(404).json({ error: 'Promotion introuvable.' })
  const error = await canManage(req, propertyId, 'promotions')
  if (error) return res.status(404).json({ error })
  await query('DELETE FROM promotions WHERE id = $1', [req.params.id])
  res.json({ success: true })
})

// --- Statistiques ----------------------------------------------------------
// Par établissement, sur les N derniers jours (90 par défaut) : réservations,
// annulations, nuits réservées, taux d'occupation, chiffre d'affaires payé,
// panier moyen et note moyenne.
router.get('/stats', async (req, res) => {
  const days = Math.min(365, Math.max(7, Number(req.query.days) || 90))
  const result = await query(
    `SELECT p.id, p.title,
       COUNT(b.id) FILTER (WHERE b.created_at >= now() - make_interval(days => $2))::int AS bookings,
       COUNT(b.id) FILTER (WHERE b.status = 'cancelled' AND b.created_at >= now() - make_interval(days => $2))::int AS cancellations,
       COALESCE(SUM(
         GREATEST(0, LEAST(b.check_out, CURRENT_DATE) - GREATEST(b.check_in, CURRENT_DATE - $2::int))
       ) FILTER (WHERE b.status != 'cancelled'), 0)::int AS nights_booked,
       COALESCE(SUM(b.total) FILTER (WHERE b.payment_status = 'paid' AND b.created_at >= now() - make_interval(days => $2)), 0)::int AS revenue,
       (SELECT AVG(r.rating)::float FROM reviews r WHERE r.property_id = p.id) AS avg_rating,
       (SELECT COUNT(*)::int FROM reviews r WHERE r.property_id = p.id) AS review_count
     FROM properties p
     LEFT JOIN bookings b ON b.property_id = p.id
     WHERE p.host_id = ANY($1)
     GROUP BY p.id, p.title
     ORDER BY p.title`,
    [hostIdsFor(req, 'bookings'), days]
  )
  const properties = result.rows.map((r) => {
    const paidBookings = r.bookings - r.cancellations
    return {
      propertyId: r.id,
      title: r.title,
      bookings: r.bookings,
      cancellations: r.cancellations,
      nightsBooked: r.nights_booked,
      occupancyRate: Math.min(100, Math.round((r.nights_booked / days) * 100)),
      revenue: r.revenue,
      averageBookingValue: paidBookings > 0 ? Math.round(r.revenue / paidBookings) : 0,
      averageRating: r.avg_rating ? Math.round(r.avg_rating * 10) / 10 : null,
      reviewCount: r.review_count
    }
  })
  const totals = properties.reduce(
    (acc, p) => ({
      bookings: acc.bookings + p.bookings,
      cancellations: acc.cancellations + p.cancellations,
      nightsBooked: acc.nightsBooked + p.nightsBooked,
      revenue: acc.revenue + p.revenue
    }),
    { bookings: 0, cancellations: 0, nightsBooked: 0, revenue: 0 }
  )
  res.json({
    days,
    totals: {
      ...totals,
      occupancyRate: properties.length ? Math.round((totals.nightsBooked / (days * properties.length)) * 100) : 0
    },
    properties
  })
})

// --- Avis reçus et réponses -----------------------------------------------
router.get('/reviews', async (req, res) => {
  const result = await query(
    `SELECT r.*, p.title AS property_title, u.first_name, u.last_name,
            EXISTS (SELECT 1 FROM bookings b WHERE b.user_id = r.user_id AND b.property_id = r.property_id
                    AND b.payment_status = 'paid' AND b.status != 'cancelled') AS verified
     FROM reviews r
     JOIN properties p ON p.id = r.property_id
     JOIN users u ON u.id = r.user_id
     WHERE p.host_id = ANY($1)
     ORDER BY r.created_at DESC`,
    [hostIdsFor(req, 'notifications')]
  )
  res.json({
    reviews: result.rows.map((row) => ({
      id: row.id,
      propertyId: row.property_id,
      propertyTitle: row.property_title,
      author: `${row.first_name} ${row.last_name.charAt(0)}.`,
      rating: row.rating,
      comment: row.comment,
      verified: !!row.verified,
      hostReply: row.host_reply,
      hostReplyAt: row.host_reply_at,
      createdAt: row.created_at
    }))
  })
})

router.post('/reviews/:id/reply', async (req, res) => {
  const review = (await query('SELECT property_id FROM reviews WHERE id = $1', [req.params.id])).rows[0]
  if (!review) return res.status(404).json({ error: 'Avis introuvable.' })
  const error = await canManage(req, review.property_id, 'notifications')
  if (error) return res.status(404).json({ error })
  const reply = (req.body?.reply || '').trim()
  await query('UPDATE reviews SET host_reply = $1, host_reply_at = $2 WHERE id = $3', [
    reply || null,
    reply ? new Date() : null,
    req.params.id
  ])
  res.json({ success: true, hostReply: reply || null })
})

// --- Profil d'hôte ---------------------------------------------------------
router.get('/profile', ownerOnly, async (req, res) => {
  res.json({ bio: req.user.bio || '' })
})

router.put('/profile', ownerOnly, async (req, res) => {
  const bio = (req.body?.bio || '').trim()
  await query('UPDATE users SET bio = $1 WHERE id = $2', [bio || null, req.user.id])
  res.json({ bio })
})

// --- Équipe et droits d'accès (propriétaire uniquement) ------------------
router.get('/team', ownerOnly, async (req, res) => {
  const result = await query(
    `SELECT t.*, u.first_name, u.last_name, u.email FROM host_team_members t
     JOIN users u ON u.id = t.member_id WHERE t.owner_id = $1 ORDER BY t.created_at ASC`,
    [req.user.id]
  )
  res.json({
    members: result.rows.map((row) => ({
      id: row.id,
      memberId: row.member_id,
      name: `${row.first_name} ${row.last_name}`,
      email: row.email,
      permissions: row.permissions,
      createdAt: row.created_at
    }))
  })
})

const cleanPermissions = (list) =>
  Array.isArray(list) ? [...new Set(list.filter((p) => TEAM_PERMISSIONS.includes(p)))] : []

router.post('/team', ownerOnly, async (req, res) => {
  const email = (req.body?.email || '').trim().toLowerCase()
  const permissions = cleanPermissions(req.body?.permissions)
  if (!email) return res.status(400).json({ error: 'Email requis.' })
  if (permissions.length === 0) return res.status(400).json({ error: 'Choisissez au moins un droit.' })

  const member = (await query('SELECT * FROM users WHERE LOWER(email) = $1', [email])).rows[0]
  if (!member) {
    return res.status(404).json({ error: "Aucun compte HomeSweetLoc avec cet email. La personne doit d'abord créer un compte." })
  }
  if (member.id === req.user.id) return res.status(400).json({ error: 'Vous êtes déjà propriétaire.' })

  const id = randomUUID()
  await query(
    `INSERT INTO host_team_members (id, owner_id, member_id, permissions) VALUES ($1, $2, $3, $4)
     ON CONFLICT (owner_id, member_id) DO UPDATE SET permissions = EXCLUDED.permissions`,
    [id, req.user.id, member.id, permissions]
  )
  res.status(201).json({ success: true })
})

router.patch('/team/:id', ownerOnly, async (req, res) => {
  const permissions = cleanPermissions(req.body?.permissions)
  if (permissions.length === 0) return res.status(400).json({ error: 'Choisissez au moins un droit.' })
  const result = await query(
    'UPDATE host_team_members SET permissions = $1 WHERE id = $2 AND owner_id = $3 RETURNING id',
    [permissions, req.params.id, req.user.id]
  )
  if (!result.rows[0]) return res.status(404).json({ error: 'Membre introuvable.' })
  res.json({ success: true })
})

router.delete('/team/:id', ownerOnly, async (req, res) => {
  await query('DELETE FROM host_team_members WHERE id = $1 AND owner_id = $2', [req.params.id, req.user.id])
  res.json({ success: true })
})

// --- Clés d'API (channel manager) -----------------------------------------
export const hashApiKey = (key) => createHash('sha256').update(key).digest('hex')

router.get('/api-keys', ownerOnly, async (req, res) => {
  const result = await query(
    'SELECT id, label, prefix, created_at, last_used_at FROM host_api_keys WHERE host_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  )
  res.json({
    keys: result.rows.map((r) => ({ id: r.id, label: r.label, prefix: r.prefix, createdAt: r.created_at, lastUsedAt: r.last_used_at }))
  })
})

router.post('/api-keys', ownerOnly, async (req, res) => {
  const label = (req.body?.label || '').trim() || 'Channel manager'
  const key = `hsl_${randomBytes(24).toString('hex')}`
  const id = randomUUID()
  await query('INSERT INTO host_api_keys (id, host_id, label, prefix, key_hash) VALUES ($1, $2, $3, $4, $5)', [
    id,
    req.user.id,
    label,
    key.slice(0, 10),
    hashApiKey(key)
  ])
  // La clé complète n'est renvoyée qu'une seule fois.
  res.status(201).json({ key, id, label })
})

router.delete('/api-keys/:id', ownerOnly, async (req, res) => {
  await query('DELETE FROM host_api_keys WHERE id = $1 AND host_id = $2', [req.params.id, req.user.id])
  res.json({ success: true })
})

// --- Revenus et versements (propriétaire uniquement) ----------------------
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

router.get('/earnings', ownerOnly, async (req, res) => {
  res.json(await computeEarnings(req.user.id))
})

router.get('/payouts', ownerOnly, async (req, res) => {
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

router.post('/payouts', ownerOnly, async (req, res) => {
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
