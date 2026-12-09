import { query } from './db.js'
import { getLoyalty } from './loyalty.js'

export const SERVICE_FEE_RATE = 0.1

export function nightsBetween(checkIn, checkOut) {
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime()
  return Math.round(diffMs / (1000 * 60 * 60 * 24))
}

// Meilleure promotion active applicable à un séjour (date d'arrivée comprise
// dans la période de la promotion et durée minimale respectée).
export async function bestPromotion(propertyId, checkIn, nights) {
  const result = await query(
    `SELECT * FROM promotions
     WHERE property_id = $1 AND is_active = true
       AND start_date <= $2 AND end_date > $2 AND min_nights <= $3
     ORDER BY discount_percent DESC LIMIT 1`,
    [propertyId, checkIn, nights]
  )
  return result.rows[0] || null
}

// Promotion en cours aujourd'hui (pour les badges des listes).
export async function currentPromotion(propertyId) {
  const result = await query(
    `SELECT * FROM promotions
     WHERE property_id = $1 AND is_active = true AND end_date > CURRENT_DATE
     ORDER BY discount_percent DESC LIMIT 1`,
    [propertyId]
  )
  return result.rows[0] || null
}

// Calcule le prix d'un séjour côté serveur, avec toutes les remises :
// promotion de l'établissement, plan non remboursable, remise fidélité.
// Les remises s'appliquent successivement sur le montant restant.
export async function quoteStay({ property, checkIn, checkOut, ratePlan, userId }) {
  const nights = nightsBetween(checkIn, checkOut)
  if (!Number.isFinite(nights) || nights <= 0) {
    return { error: 'Dates de séjour invalides.' }
  }

  const baseSubtotal = Math.round(property.price * nights)
  const lines = []
  let running = baseSubtotal

  const applyPercent = (label, percent) => {
    const amount = Math.round(running * (percent / 100))
    if (amount > 0) {
      lines.push({ label, percent, amount })
      running -= amount
    }
  }

  const promo = await bestPromotion(property.id, checkIn, nights)
  if (promo) applyPercent(`Promotion « ${promo.name} »`, promo.discount_percent)

  const effectiveRatePlan =
    ratePlan === 'non_refundable' && property.non_refundable_discount > 0 ? 'non_refundable' : 'flexible'
  if (effectiveRatePlan === 'non_refundable') {
    applyPercent('Tarif non remboursable', property.non_refundable_discount)
  }

  const perks = []
  const loyalty = userId ? await getLoyalty(userId) : null
  if (loyalty && property.loyalty_eligible) {
    applyPercent(`HomeSweet Club ${loyalty.levelName}`, loyalty.discountPercent)
    if (loyalty.level >= 2) {
      if (property.breakfast_perk) perks.push('Petit-déjeuner offert')
      perks.push('Surclassement selon disponibilité')
    }
  }

  const discount = baseSubtotal - running
  const subtotal = running
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE)
  return {
    nights,
    pricePerNight: property.price,
    baseSubtotal,
    discountLines: lines,
    discount,
    subtotal,
    serviceFee,
    total: subtotal + serviceFee,
    ratePlan: effectiveRatePlan,
    freeCancellation: effectiveRatePlan === 'flexible' && !!property.free_cancellation,
    perks,
    loyaltyLevel: loyalty?.level ?? null,
  }
}

export function makeReference(prefix = 'HSL') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return `${prefix}-${code}`
}
