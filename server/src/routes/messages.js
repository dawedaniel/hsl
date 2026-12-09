import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

// Messagerie voyageur -> hôte : un fil par (hébergement, voyageur). Le
// voyageur ne voit/n'écrit que son propre fil sur un hébergement donné.
router.get('/:propertyId/mine', async (req, res) => {
  const result = await query(
    `SELECT * FROM messages WHERE property_id = $1 AND traveler_id = $2 ORDER BY created_at ASC`,
    [req.params.propertyId, req.user.id]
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

router.post('/:propertyId/mine', async (req, res) => {
  const { body } = req.body || {}
  if (!body || !body.trim()) {
    return res.status(400).json({ error: 'Message vide.' })
  }

  const propertyResult = await query('SELECT host_id FROM properties WHERE id = $1', [req.params.propertyId])
  const property = propertyResult.rows[0]
  if (!property) {
    return res.status(404).json({ error: 'Hébergement introuvable.' })
  }
  if (property.host_id === req.user.id) {
    return res.status(400).json({ error: 'Vous ne pouvez pas vous écrire à vous-même.' })
  }

  const id = randomUUID()
  await query(
    'INSERT INTO messages (id, property_id, traveler_id, sender_id, body) VALUES ($1, $2, $3, $4, $5)',
    [id, req.params.propertyId, req.user.id, req.user.id, body.trim()]
  )
  res.status(201).json({ message: { id, senderId: req.user.id, body: body.trim(), createdAt: new Date().toISOString() } })
})

export default router
