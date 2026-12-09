import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

async function toSummary(row) {
  const imagesResult = await query(
    'SELECT url FROM property_images WHERE property_id = $1 ORDER BY position ASC',
    [row.id]
  )
  const amenitiesResult = await query('SELECT name FROM property_amenities WHERE property_id = $1', [row.id])
  const images = imagesResult.rows.map((r) => r.url)
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    price: row.price,
    rating: row.rating,
    reviews: row.review_count,
    image: images[0] || '',
    rooms: row.bedrooms,
    guests: row.guests,
    type: row.type,
    featured: !!row.featured,
    amenities: amenitiesResult.rows.map((r) => r.name)
  }
}

router.get('/', async (req, res) => {
  const favResult = await query(
    'SELECT property_id FROM favorites WHERE user_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  )
  const ids = favResult.rows.map((r) => r.property_id)

  const favorites = []
  for (const id of ids) {
    const propResult = await query('SELECT * FROM properties WHERE id = $1', [id])
    if (propResult.rows[0]) {
      favorites.push(await toSummary(propResult.rows[0]))
    }
  }

  res.json({ favorites })
})

router.post('/:propertyId', async (req, res) => {
  const propResult = await query('SELECT id FROM properties WHERE id = $1', [req.params.propertyId])
  if (!propResult.rows[0]) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  await query(
    'INSERT INTO favorites (user_id, property_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [req.user.id, req.params.propertyId]
  )
  res.status(201).json({ success: true })
})

router.delete('/:propertyId', async (req, res) => {
  await query('DELETE FROM favorites WHERE user_id = $1 AND property_id = $2', [
    req.user.id,
    req.params.propertyId
  ])
  res.json({ success: true })
})

export default router
