import { query } from './db.js'

// Programme de fidélité "HomeSweet Club".
//  - Niveau 1 : dès l'inscription. 10 % de remise sur les séjours et
//    voitures participants.
//  - Niveau 2 : à partir de 5 réservations effectuées. Jusqu'à 15 % de
//    remise, petit-déjeuner offert et surclassement sur certains séjours.
// Chaque réservation payée et non annulée (hébergement, vol, voiture,
// taxi, activité) compte pour la progression.
export const LEVEL_2_THRESHOLD = 5

export const LEVELS = {
  1: { name: 'Niveau 1', discountPercent: 10 },
  2: { name: 'Niveau 2', discountPercent: 15 },
}

export async function countCompletedBookings(userId) {
  const result = await query(
    `SELECT
       (SELECT COUNT(*) FROM bookings
         WHERE user_id = $1 AND payment_status = 'paid' AND status != 'cancelled')::int
     + (SELECT COUNT(*) FROM travel_bookings
         WHERE user_id = $1 AND payment_status = 'paid' AND status != 'cancelled')::int AS count`,
    [userId]
  )
  return result.rows[0].count
}

export async function getLoyalty(userId) {
  if (!userId) return null
  const completedBookings = await countCompletedBookings(userId)
  const level = completedBookings >= LEVEL_2_THRESHOLD ? 2 : 1
  return {
    programName: 'HomeSweet Club',
    level,
    levelName: LEVELS[level].name,
    discountPercent: LEVELS[level].discountPercent,
    completedBookings,
    nextLevelAt: level === 1 ? LEVEL_2_THRESHOLD : null,
    bookingsToNextLevel: level === 1 ? LEVEL_2_THRESHOLD - completedBookings : 0,
    benefits:
      level === 2
        ? ['15 % de remise sur les séjours et voitures participants', 'Petit-déjeuner offert sur certains séjours', 'Surclassement selon disponibilité']
        : ['10 % de remise sur les séjours et voitures participants'],
  }
}
