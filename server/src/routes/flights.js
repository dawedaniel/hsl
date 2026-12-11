import { Router } from 'express'
import { randomUUID } from 'crypto'
import { Duffel } from '@duffel/api'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
import { simulateProviderCharge, validatePaymentInput } from './payments.js'

// Vols réels via l'API Duffel (https://duffel.com/docs).
// Nécessite DUFFEL_TOKEN dans server/.env (jeton "duffel_test_..." en test).

const router = Router()
const duffel = process.env.DUFFEL_TOKEN ? new Duffel({ token: process.env.DUFFEL_TOKEN }) : null

const CABINS = ['economy', 'premium_economy', 'business', 'first']
const IATA = /^[A-Z]{3}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

router.use((req, res, next) => {
  if (!duffel) return res.status(503).json({ error: 'Réservation de vols indisponible (DUFFEL_TOKEN non configuré).' })
  next()
})

// Transforme une erreur Duffel en réponse lisible, sans exposer de détails internes.
function sendDuffelError(res, err) {
  console.error('Duffel :', err?.errors || err)
  const status = err?.meta?.status
  const message = err?.errors?.[0]?.message
  if (status && status >= 400 && status < 500) {
    return res.status(status === 404 ? 404 : 400).json({ error: message || 'Requête refusée par le fournisseur de vols.' })
  }
  return res.status(502).json({ error: 'Le fournisseur de vols ne répond pas. Réessayez plus tard.' })
}

function toOffer(o) {
  return {
    id: o.id,
    airline: o.owner.name,
    airlineLogo: o.owner.logo_symbol_url,
    price: o.total_amount,
    currency: o.total_currency,
    expiresAt: o.expires_at,
    slices: o.slices.map((s) => ({
      origin: s.origin.iata_code,
      destination: s.destination.iata_code,
      duration: s.duration,
      segments: s.segments.map((seg) => ({
        from: seg.origin.iata_code,
        to: seg.destination.iata_code,
        departingAt: seg.departing_at,
        arrivingAt: seg.arriving_at,
        flight: `${seg.marketing_carrier.iata_code}${seg.marketing_carrier_flight_number}`
      }))
    }))
  }
}

// 1. Recherche de vols
// Body : { origin: "DLA", destination: "CDG", date: "2027-01-20",
//          returnDate?: "2027-01-30", adults?: 1, cabin?: "economy" }
router.post('/search', async (req, res) => {
  const origin = String(req.body?.origin || '').trim().toUpperCase()
  const destination = String(req.body?.destination || '').trim().toUpperCase()
  const { date, returnDate } = req.body || {}
  const adults = Number(req.body?.adults ?? 1)
  const cabin = req.body?.cabin || 'economy'

  if (!IATA.test(origin) || !IATA.test(destination)) {
    return res.status(400).json({ error: 'Codes aéroport invalides (3 lettres, ex. DLA, CDG).' })
  }
  if (origin === destination) return res.status(400).json({ error: 'Départ et destination identiques.' })
  if (!DATE.test(date || '')) return res.status(400).json({ error: 'Date de départ invalide (AAAA-MM-JJ).' })
  if (returnDate && (!DATE.test(returnDate) || returnDate < date)) {
    return res.status(400).json({ error: 'Date de retour invalide.' })
  }
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) {
    return res.status(400).json({ error: 'Nombre de passagers invalide (1 à 9).' })
  }
  if (!CABINS.includes(cabin)) return res.status(400).json({ error: 'Classe de cabine invalide.' })

  const slices = [{ origin, destination, departure_date: date }]
  if (returnDate) slices.push({ origin: destination, destination: origin, departure_date: returnDate })

  try {
    const offerRequest = await duffel.offerRequests.create({
      slices,
      passengers: Array.from({ length: adults }, () => ({ type: 'adult' })),
      cabin_class: cabin,
      return_offers: true
    })
    const offers = offerRequest.data.offers
      .slice()
      .sort((a, b) => Number(a.total_amount) - Number(b.total_amount))
      .slice(0, 50)
      .map(toOffer)
    res.json({
      offerRequestId: offerRequest.data.id,
      passengerIds: offerRequest.data.passengers.map((p) => p.id),
      offers
    })
  } catch (err) {
    sendDuffelError(res, err)
  }
})

// 2. Offre actualisée (à appeler avant de demander les infos passagers et le paiement)
router.get('/offers/:id', async (req, res) => {
  try {
    const offer = await duffel.offers.get(req.params.id)
    res.json({ offer: toOffer(offer.data), passengerIds: offer.data.passengers.map((p) => p.id) })
  } catch (err) {
    sendDuffelError(res, err)
  }
})

function validatePassengers(passengers, expectedIds) {
  if (!Array.isArray(passengers) || passengers.length !== expectedIds.length) {
    return 'Informations passagers incomplètes.'
  }
  for (const p of passengers) {
    if (!expectedIds.includes(p.id)) return 'Passager inconnu pour cette offre.'
    if (!['mr', 'ms', 'mrs', 'miss', 'dr'].includes(p.title)) return 'Civilité invalide.'
    if (!['m', 'f'].includes(p.gender)) return 'Genre invalide.'
    if (!p.given_name?.trim() || !p.family_name?.trim()) return 'Nom et prénom requis pour chaque passager.'
    if (!DATE.test(p.born_on || '')) return 'Date de naissance invalide (AAAA-MM-JJ).'
    if (!/^\S+@\S+\.\S+$/.test(p.email || '')) return 'Email passager invalide.'
    if (!/^\+\d{8,15}$/.test(p.phone_number || '')) return 'Téléphone au format international requis (ex. +237600000000).'
  }
  return null
}

// 3. Paiement client puis création de la commande Duffel
// Body : { offerId, passengers: [{ id, title, gender, given_name, family_name,
//          born_on, email, phone_number }], provider, phone?, card? }
// Le montant n'est PAS pris du client : il est relu chez Duffel.
router.post('/orders', requireAuth, async (req, res) => {
  const { offerId, passengers, provider, phone, card } = req.body || {}
  if (!offerId) return res.status(400).json({ error: 'Offre manquante.' })

  const paymentError = validatePaymentInput({ provider, phone, card })
  if (paymentError) return res.status(400).json({ error: paymentError })

  let offer
  try {
    offer = (await duffel.offers.get(offerId)).data
  } catch (err) {
    return sendDuffelError(res, err)
  }
  if (new Date(offer.expires_at) <= new Date()) {
    return res.status(409).json({ error: 'Cette offre a expiré. Relancez la recherche.' })
  }

  const passengerError = validatePassengers(passengers, offer.passengers.map((p) => p.id))
  if (passengerError) return res.status(400).json({ error: passengerError })

  // Encaissement du client AVANT d'engager le solde Duffel.
  // TODO : remplacer le simulateur par le vrai prestataire (CinetPay, Notch Pay, Stripe...).
  const charge = simulateProviderCharge({ provider, phone, card })
  if (!charge.success) return res.status(402).json({ error: charge.reason })

  let order
  try {
    order = await duffel.orders.create({
      type: 'instant',
      selected_offers: [offer.id],
      payments: [{ type: 'balance', currency: offer.total_currency, amount: offer.total_amount }],
      passengers: passengers.map((p) => ({
        id: p.id,
        title: p.title,
        gender: p.gender,
        given_name: p.given_name.trim(),
        family_name: p.family_name.trim(),
        born_on: p.born_on,
        email: p.email,
        phone_number: p.phone_number
      }))
    })
  } catch (err) {
    // Le client a été débité mais la commande a échoué : à rembourser.
    // TODO : déclencher le remboursement auprès du vrai prestataire de paiement.
    console.error(`Commande Duffel échouée après paiement (user ${req.user.id}, offre ${offer.id}) : remboursement requis.`)
    return sendDuffelError(res, err)
  }

  const id = randomUUID()
  await query(
    `INSERT INTO flight_orders (id, user_id, duffel_order_id, booking_reference, offer_id, amount, currency, payment_provider, itinerary)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id, req.user.id, order.data.id, order.data.booking_reference, offer.id,
      order.data.total_amount, order.data.total_currency, provider, JSON.stringify(toOffer(offer).slices)
    ]
  )

  res.status(201).json({
    id,
    orderId: order.data.id,
    bookingReference: order.data.booking_reference,
    amount: order.data.total_amount,
    currency: order.data.total_currency
  })
})

// 4. Billets réservés par l'utilisateur connecté
router.get('/orders', requireAuth, async (req, res) => {
  const result = await query('SELECT * FROM flight_orders WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id])
  res.json({
    orders: result.rows.map((r) => ({
      id: r.id,
      orderId: r.duffel_order_id,
      bookingReference: r.booking_reference,
      amount: r.amount,
      currency: r.currency,
      itinerary: r.itinerary,
      createdAt: r.created_at
    }))
  })
})

export default router
