import { randomUUID } from 'crypto'
import { query } from './db.js'

// Offres de démonstration (compagnies fictives) insérées UNIQUEMENT si le
// catalogue voyage est vide : aucune donnée existante n'est jamais modifiée.
const flights = [
  ['Douala', 'Yaoundé', 'Sahel Airways', '07:15', '08:05', 50, 65000, 'Économique'],
  ['Douala', 'Yaoundé', 'Equator Jet', '12:40', '13:35', 55, 58000, 'Économique'],
  ['Douala', 'Yaoundé', 'Atlantic Wings', '18:20', '19:10', 50, 72000, 'Économique'],
  ['Yaoundé', 'Douala', 'Sahel Airways', '09:00', '09:50', 50, 64000, 'Économique'],
  ['Yaoundé', 'Douala', 'Equator Jet', '17:30', '18:25', 55, 57000, 'Économique'],
  ['Douala', 'Paris', 'Atlantic Wings', '23:10', '06:20', 430, 520000, 'Économique'],
  ['Douala', 'Paris', 'Equator Jet', '22:00', '07:45', 585, 455000, 'Économique (1 escale)'],
  ['Douala', 'Paris', 'Atlantic Wings', '23:10', '06:20', 430, 1350000, 'Affaires'],
  ['Paris', 'Douala', 'Atlantic Wings', '10:45', '17:10', 445, 535000, 'Économique'],
  ['Yaoundé', 'Paris', 'Sahel Airways', '23:55', '07:00', 425, 498000, 'Économique'],
  ['Douala', 'Lagos', 'Equator Jet', '10:15', '11:05', 50, 142000, 'Économique'],
  ['Douala', 'Abidjan', 'Sahel Airways', '08:30', '11:15', 225, 238000, 'Économique'],
  ['Douala', 'Garoua', 'Kribi Air', '06:45', '08:20', 95, 89000, 'Économique'],
]

const cars = [
  ['Douala', 'DriveCam', 'Toyota Corolla ou similaire', 'Berline', 5, 35000, true],
  ['Douala', 'LocAuto Cameroun', 'Toyota RAV4 ou similaire', 'SUV', 5, 52000, true],
  ['Douala', 'Rent&Go', 'Suzuki Swift ou similaire', 'Citadine', 4, 25000, false],
  ['Yaoundé', 'DriveCam', 'Toyota Land Cruiser ou similaire', '4x4', 7, 85000, true],
  ['Yaoundé', 'Rent&Go', 'Hyundai Accent ou similaire', 'Berline', 5, 30000, true],
  ['Kribi', 'LocAuto Cameroun', 'Mitsubishi Pajero ou similaire', '4x4', 5, 70000, false],
]

const taxis = [
  ['Aéroport de Douala', 'TaxiPlus Aéroport', 'Berline standard', 3, 15000],
  ['Aéroport de Douala', 'CityRide', 'Monospace', 6, 25000],
  ['Aéroport de Douala', 'CityRide', 'Berline premium', 3, 30000],
  ['Aéroport de Yaoundé-Nsimalen', 'TaxiPlus Aéroport', 'Berline standard', 3, 20000],
  ['Aéroport de Yaoundé-Nsimalen', 'CityRide', 'Monospace', 6, 32000],
]

const attractions = [
  ['Kribi', 'Excursion aux chutes de la Lobé en pirogue', 'Visite guidée', 15000, false, 'https://images.pexels.com/photos/2743287/pexels-photo-2743287.jpeg'],
  ['Yaoundé', 'Billet Musée national de Yaoundé', 'Musée', 5000, true, 'https://images.pexels.com/photos/2372978/pexels-photo-2372978.jpeg'],
  ['Limbe', 'Visite du jardin botanique et du centre de la faune', 'Nature', 8000, true, 'https://images.pexels.com/photos/1903702/pexels-photo-1903702.jpeg'],
  ['Buea', 'Randonnée guidée sur le Mont Cameroun (journée)', 'Aventure', 45000, false, 'https://images.pexels.com/photos/1365425/pexels-photo-1365425.jpeg'],
  ['Douala', 'Tour de la ville et marché artisanal', 'Visite guidée', 12000, false, 'https://images.pexels.com/photos/1036857/pexels-photo-1036857.jpeg'],
  ['Douala', 'Croisière au coucher du soleil sur le Wouri', 'Croisière', 20000, true, 'https://images.pexels.com/photos/1430677/pexels-photo-1430677.jpeg'],
]

export async function seedTravelOffersIfEmpty() {
  const existing = await query('SELECT COUNT(*)::int AS count FROM travel_offers')
  if (existing.rows[0].count > 0) return

  const insert = (o) =>
    query(
      `INSERT INTO travel_offers
         (id, kind, title, company, city, destination, depart_time, arrive_time, duration_minutes, price,
          capacity, category, description, image, free_cancellation, skip_the_line, flexible_dropoff, loyalty_eligible, rating)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        randomUUID(), o.kind, o.title, o.company, o.city, o.destination ?? null, o.departTime ?? null,
        o.arriveTime ?? null, o.durationMinutes ?? null, o.price, o.capacity ?? 1, o.category ?? null,
        o.description ?? null, o.image ?? null, o.freeCancellation ?? true, o.skipTheLine ?? false,
        o.flexibleDropoff ?? false, o.loyaltyEligible ?? false, o.rating ?? 0,
      ]
    )

  for (const [from, to, company, dep, arr, dur, price, cabin] of flights) {
    await insert({
      kind: 'flight', title: `${from} → ${to}`, company, city: from, destination: to,
      departTime: dep, arriveTime: arr, durationMinutes: dur, price, capacity: 180, category: cabin,
      freeCancellation: !cabin.startsWith('Économique (1'), rating: 4 + Math.round(Math.random() * 8) / 10,
    })
  }
  for (const [city, company, model, category, seats, price, loyalty] of cars) {
    await insert({
      kind: 'car', title: model, company, city, category, capacity: seats, price,
      description: 'Kilométrage illimité, assurance au tiers incluse.',
      flexibleDropoff: true, freeCancellation: true, loyaltyEligible: loyalty, rating: 4.3,
    })
  }
  for (const [airport, company, vehicle, passengers, price] of taxis) {
    await insert({
      kind: 'taxi', title: `${vehicle} — ${airport}`, company, city: airport, category: vehicle,
      capacity: passengers, price, description: 'Chauffeur avec pancarte à votre nom, suivi du vol, 60 min d\'attente offertes.',
      freeCancellation: true, rating: 4.6,
    })
  }
  for (const [city, title, category, price, skip, image] of attractions) {
    await insert({
      kind: 'attraction', title, company: 'VoyagesCam Excursions', city, category, price, capacity: 30,
      skipTheLine: skip, image, freeCancellation: true, rating: 4.7,
      description: 'Réservation confirmée immédiatement, billet électronique.',
    })
  }
}
