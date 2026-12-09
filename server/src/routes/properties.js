import { Router } from 'express'
import { query } from '../db.js'
import { optionalAuth } from '../middleware/auth.js'
import { resolveCoordinates } from '../geo.js'
import { currentPromotion, quoteStay } from '../pricing.js'

const router = Router()

// Associe un nom d'icône générique à un équipement, à partir de mots-clés
// présents dans son nom (le nom lui-même vient du serveur, en français).
function amenityIcon(name) {
  const normalized = name.toLowerCase()
  if (normalized.includes('wi-fi') || normalized.includes('wifi')) return 'wifi'
  if (normalized.includes('parking')) return 'car'
  if (normalized.includes('piscine')) return 'waves'
  if (normalized.includes('climatisation')) return 'wind'
  if (normalized.includes('petit-déjeuner') || normalized.includes('breakfast')) return 'coffee'
  if (normalized.includes('cuisine')) return 'utensils'
  return 'check'
}

async function getImages(propertyId) {
  const result = await query(
    'SELECT url FROM property_images WHERE property_id = $1 ORDER BY position ASC',
    [propertyId]
  )
  return result.rows.map((r) => r.url)
}

async function getAmenities(propertyId) {
  const result = await query('SELECT name FROM property_amenities WHERE property_id = $1', [propertyId])
  return result.rows.map((r) => r.name)
}

async function getRules(propertyId) {
  const result = await query('SELECT rule FROM property_rules WHERE property_id = $1', [propertyId])
  return result.rows.map((r) => r.rule)
}

// Note moyenne et nombre d'avis calculés à partir des VRAIS avis laissés
// par les voyageurs. Tant qu'un hébergement n'a reçu aucun avis, on retombe
// sur la note de lancement enregistrée sur la fiche (property.rating).
async function getReviewStats(propertyId, fallbackRating, fallbackCount) {
  const result = await query(
    'SELECT COUNT(*)::int AS count, AVG(rating)::float AS average FROM reviews WHERE property_id = $1',
    [propertyId]
  )
  const { count, average } = result.rows[0]
  if (count > 0) {
    return { rating: Math.round(average * 10) / 10, reviewCount: count }
  }
  return { rating: fallbackRating, reviewCount: fallbackCount }
}

// Forme attendue par le frontend (voir src/types.ts) : une liste
// d'hébergements "résumés" pour les cartes, et un détail complet pour la
// page d'un hébergement.
async function toSummary(row) {
  const images = await getImages(row.id)
  const amenities = await getAmenities(row.id)
  const { rating, reviewCount } = await getReviewStats(row.id, row.rating, row.review_count)
  const coords = resolveCoordinates(row)
  const promo = await currentPromotion(row.id)
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    price: row.price,
    rating,
    reviews: reviewCount,
    image: images[0] || '',
    rooms: row.bedrooms,
    guests: row.guests,
    type: row.type,
    rentalType: row.rental_type,
    featured: !!row.featured,
    instantBook: !!row.instant_book,
    amenities,
    freeCancellation: !!row.free_cancellation,
    nonRefundableDiscount: row.non_refundable_discount || 0,
    loyaltyEligible: !!row.loyalty_eligible,
    latitude: coords.latitude,
    longitude: coords.longitude,
    promotion: promo
      ? { name: promo.name, discountPercent: promo.discount_percent, startDate: promo.start_date, endDate: promo.end_date, minNights: promo.min_nights }
      : null
  }
}

async function toDetail(row) {
  const summary = await toSummary(row)
  const images = await getImages(row.id)
  const amenityNames = await getAmenities(row.id)
  const rules = await getRules(row.id)

  let host = { name: 'Hôte HomeSweetLoc', avatar: '', rating: 0, reviews: 0, verified: false, joinDate: '' }
  if (row.host_id) {
    const hostResult = await query('SELECT * FROM users WHERE id = $1', [row.host_id])
    const hostRow = hostResult.rows[0]
    if (hostRow) {
      host = {
        name: `${hostRow.first_name} ${hostRow.last_name}`,
        avatar: hostRow.avatar || '',
        rating: hostRow.rating,
        reviews: hostRow.review_count,
        verified: !!hostRow.is_superhost,
        joinDate: new Date(hostRow.created_at).getFullYear().toString(),
        bio: hostRow.bio || ''
      }
    }
  }

  return {
    ...summary,
    images,
    bathrooms: row.bathrooms,
    description: row.description,
    amenitiesDetailed: amenityNames.map((name) => ({ name, icon: amenityIcon(name) })),
    host,
    rules,
    address: row.location,
    languages: row.languages || [],
    paymentMethods: row.payment_methods || [],
    breakfastPerk: !!row.breakfast_perk
  }
}

router.get('/', async (req, res) => {
  const { location, type, minPrice, maxPrice, guests, rentalType, bedrooms, amenities, checkIn, checkOut, freeCancellation, minRating } = req.query

  const conditions = []
  const params = []

  if (location) {
    params.push(`%${location}%`)
    conditions.push(`location ILIKE $${params.length}`)
  }
  if (type) {
    params.push(type)
    conditions.push(`type = $${params.length}`)
  }
  if (minPrice) {
    params.push(Number(minPrice))
    conditions.push(`price >= $${params.length}`)
  }
  if (maxPrice) {
    params.push(Number(maxPrice))
    conditions.push(`price <= $${params.length}`)
  }
  if (guests) {
    params.push(Number(guests))
    conditions.push(`guests >= $${params.length}`)
  }
  if (bedrooms) {
    params.push(Number(bedrooms))
    conditions.push(`bedrooms >= $${params.length}`)
  }
  if (rentalType && rentalType !== 'any') {
    params.push(rentalType)
    conditions.push(`(rental_type = $${params.length} OR rental_type = 'both')`)
  }

  if (freeCancellation === 'true') {
    conditions.push('free_cancellation = true')
  }

  // Filtre par équipements (plus de 100 combinaisons possibles en pratique) :
  // le logement doit posséder TOUS les équipements demandés.
  const amenityList = typeof amenities === 'string'
    ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
    : []
  if (amenityList.length > 0) {
    params.push(amenityList)
    conditions.push(
      `(SELECT COUNT(DISTINCT pa.name) FROM property_amenities pa
        WHERE pa.property_id = properties.id AND pa.name = ANY($${params.length}::text[])) = ${amenityList.length}`
    )
  }

  // Disponibilité réelle pour les dates recherchées : on exclut les
  // hébergements déjà réservés (réservations non annulées) ou dont l'hôte a
  // bloqué manuellement les dates demandées sur son calendrier.
  if (checkIn && checkOut) {
    params.push(checkOut, checkIn)
    const checkOutIdx = params.length - 1
    const checkInIdx = params.length
    conditions.push(`
      NOT EXISTS (
        SELECT 1 FROM bookings b
        WHERE b.property_id = properties.id
          AND b.status != 'cancelled'
          AND b.check_in < $${checkOutIdx} AND b.check_out > $${checkInIdx}
      )
      AND NOT EXISTS (
        SELECT 1 FROM property_blocked_dates pbd
        WHERE pbd.property_id = properties.id
          AND pbd.start_date < $${checkOutIdx} AND pbd.end_date > $${checkInIdx}
      )
    `)
  }

  // Seuls les hébergements publiés (validés par un administrateur) sont
  // visibles publiquement. Les annonces en attente de validation restent
  // visibles par leur hôte (espace propriétaire) et par l'administration.
  conditions.push(`is_published = true`)

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await query(`SELECT * FROM properties ${where} ORDER BY created_at DESC`, params)
  let summaries = await Promise.all(result.rows.map(toSummary))
  // La note affichée est calculée à partir des avis : le filtre "note
  // minimale" s'applique donc après ce calcul.
  const ratingThreshold = Number(minRating)
  if (Number.isFinite(ratingThreshold) && ratingThreshold > 0) {
    summaries = summaries.filter((p) => p.rating >= ratingThreshold)
  }
  res.json({ properties: summaries })
})

router.get('/:id', async (req, res) => {
  const result = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  const row = result.rows[0]
  if (!row || !row.is_published) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  res.json({ property: await toDetail(row) })
})

// Devis détaillé d'un séjour (promotions, plan tarifaire, remise fidélité si
// l'utilisateur est connecté). Le montant final est recalculé à l'identique
// lors de la création de la réservation.
router.post('/:id/quote', optionalAuth, async (req, res) => {
  const result = await query('SELECT * FROM properties WHERE id = $1', [req.params.id])
  const row = result.rows[0]
  if (!row || !row.is_published) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  const { checkIn, checkOut, ratePlan } = req.body || {}
  if (!checkIn || !checkOut) {
    return res.status(400).json({ error: 'Dates requises.' })
  }
  const quote = await quoteStay({ property: row, checkIn, checkOut, ratePlan, userId: req.user?.id })
  if (quote.error) return res.status(400).json({ error: quote.error })
  res.json({ quote })
})

export default router
