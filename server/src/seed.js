import bcrypt from 'bcryptjs'
import { randomUUID } from 'crypto'
import { pool, initSchema } from './db.js'
import { demoUsers, properties } from './seedData.js'

const DEMO_PASSWORD = 'password123'

async function seed() {
  const client = await pool.connect()

  try {
    await initSchema()

    await client.query('BEGIN')

    // Nettoyage complet (ordre inverse des dépendances).
    await client.query('DELETE FROM messages')
    await client.query('DELETE FROM property_blocked_dates')
    await client.query('DELETE FROM partner_profiles')
    await client.query('DELETE FROM payouts')
    await client.query('DELETE FROM payments')
    await client.query('DELETE FROM reviews')
    await client.query('DELETE FROM bookings')
    await client.query('DELETE FROM favorites')
    await client.query('DELETE FROM property_rules')
    await client.query('DELETE FROM property_amenities')
    await client.query('DELETE FROM property_images')
    await client.query('DELETE FROM properties')
    await client.query('DELETE FROM users')
    await client.query('UPDATE platform_settings SET commission_rate = 10 WHERE id = 1')

    const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10)
    const userIdByEmail = new Map()

    for (const user of demoUsers) {
      const id = randomUUID()
      userIdByEmail.set(user.email, id)
      // Les comptes de démonstration (hôtes et admin) sont déjà vérifiés,
      // pour ne pas afficher de bandeau "en attente de validation" inutile
      // sur des données de démo.
      const isVerified = user.accountType === 'host' || user.accountType === 'admin'
      await client.query(
        `INSERT INTO users
           (id, email, password_hash, first_name, last_name, account_type, avatar, response_rate, rating, review_count, is_superhost, is_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          id,
          user.email,
          passwordHash,
          user.firstName,
          user.lastName,
          user.accountType,
          user.avatar || null,
          user.responseRate ?? 100,
          user.rating ?? 0,
          user.reviewCount ?? 0,
          user.isSuperhost ?? false,
          isVerified
        ]
      )

      if (user.accountType === 'partner' && user.partnerProfile) {
        const pp = user.partnerProfile
        await client.query(
          `INSERT INTO partner_profiles (id, company_name, partner_type, description, phone, website, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [id, pp.companyName, pp.partnerType, pp.description || null, pp.phone || null, pp.website || null, pp.status || 'pending']
        )
      }
    }

    for (const property of properties) {
      const hostId = userIdByEmail.get(property.hostEmail) || null
      await client.query(
        `INSERT INTO properties
           (id, title, description, type, location, price, rating, review_count, guests, bedrooms, beds, bathrooms, featured, rental_type, is_published, instant_book, host_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        [
          property.id,
          property.title,
          property.description,
          property.type,
          property.location,
          property.price,
          property.rating,
          property.reviewCount,
          property.guests,
          property.bedrooms,
          property.beds,
          property.bathrooms,
          property.featured,
          property.rentalType || 'both',
          true,
          property.instantBook !== false,
          hostId
        ]
      )

      for (let i = 0; i < property.images.length; i++) {
        await client.query(
          'INSERT INTO property_images (property_id, url, position) VALUES ($1, $2, $3)',
          [property.id, property.images[i], i]
        )
      }
      for (const name of property.amenities) {
        await client.query(
          'INSERT INTO property_amenities (property_id, name) VALUES ($1, $2)',
          [property.id, name]
        )
      }
      for (const rule of property.rules) {
        await client.query(
          'INSERT INTO property_rules (property_id, rule) VALUES ($1, $2)',
          [property.id, rule]
        )
      }
    }

    // Quelques avis de démonstration (la voyageuse laisse un avis sur 3 hébergements).
    const travelerId = userIdByEmail.get('sophie.martin@email.com')
    if (travelerId) {
      const demoReviews = [
        { propertyId: 'prop-1', rating: 5, comment: 'Séjour exceptionnel, la villa est encore plus belle qu\'en photo et l\'accueil de l\'hôte était parfait.' },
        { propertyId: 'prop-2', rating: 4, comment: 'Très bien situé, propre et confortable. Un peu bruyant le soir à cause de la rue.' },
        { propertyId: 'prop-3', rating: 5, comment: 'Le bungalow les pieds dans le sable, exactement comme décrit. On y retourne !' },
      ]
      for (const review of demoReviews) {
        await client.query(
          `INSERT INTO reviews (id, property_id, user_id, rating, comment)
           VALUES ($1, $2, $3, $4, $5)`,
          [randomUUID(), review.propertyId, travelerId, review.rating, review.comment]
        )
      }
    }

    await client.query('COMMIT')

    console.log(`Base de données initialisée : ${demoUsers.length} comptes, ${properties.length} hébergements.`)
    console.log(`Mot de passe de démo (tous les comptes) : ${DEMO_PASSWORD}`)
    console.log('Comptes : sophie.martin@email.com (voyageuse), thomas.dubois@email.com / amara.ngo@email.com / julien.petit@email.com (hôtes), admin@homesweetloc.fr (admin)')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
    await pool.end()
  }
}

seed().catch((err) => {
  console.error('Échec du seed :', err)
  process.exit(1)
})
