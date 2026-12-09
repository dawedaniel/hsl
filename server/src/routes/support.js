import { Router } from 'express'
import { randomUUID } from 'crypto'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

// Messagerie avec l'assistance HomeSweetLoc : chaque utilisateur (voyageur,
// établissement, partenaire) a un fil unique avec l'équipe support, qui y
// répond depuis l'espace admin.
const router = Router()
router.use(requireAuth)

const toMessage = (row) => ({
  id: row.id,
  senderId: row.sender_id,
  fromSupport: row.sender_id !== row.user_id,
  body: row.body,
  createdAt: row.created_at
})

router.get('/mine', async (req, res) => {
  const result = await query('SELECT * FROM support_messages WHERE user_id = $1 ORDER BY created_at ASC', [req.user.id])
  res.json({ messages: result.rows.map(toMessage) })
})

router.post('/mine', async (req, res) => {
  const body = (req.body?.body || '').trim()
  if (!body) return res.status(400).json({ error: 'Message vide.' })
  const id = randomUUID()
  await query('INSERT INTO support_messages (id, user_id, sender_id, body) VALUES ($1, $2, $2, $3)', [id, req.user.id, body])
  const row = (await query('SELECT * FROM support_messages WHERE id = $1', [id])).rows[0]
  res.status(201).json({ message: toMessage(row) })
})

// --- Côté assistance (admin) ---------------------------------------------
router.get('/threads', requireRole('admin'), async (req, res) => {
  const result = await query(
    `SELECT DISTINCT ON (s.user_id) s.user_id, s.body, s.sender_id, s.created_at,
            u.first_name, u.last_name, u.email, u.account_type
     FROM support_messages s JOIN users u ON u.id = s.user_id
     ORDER BY s.user_id, s.created_at DESC`
  )
  res.json({
    threads: result.rows
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((r) => ({
        userId: r.user_id,
        userName: `${r.first_name} ${r.last_name}`,
        userEmail: r.email,
        accountType: r.account_type,
        lastMessage: r.body,
        awaitingReply: r.sender_id === r.user_id,
        lastMessageAt: r.created_at
      }))
  })
})

router.get('/threads/:userId', requireRole('admin'), async (req, res) => {
  const result = await query('SELECT * FROM support_messages WHERE user_id = $1 ORDER BY created_at ASC', [req.params.userId])
  res.json({ messages: result.rows.map(toMessage) })
})

router.post('/threads/:userId', requireRole('admin'), async (req, res) => {
  const body = (req.body?.body || '').trim()
  if (!body) return res.status(400).json({ error: 'Message vide.' })
  const user = (await query('SELECT id FROM users WHERE id = $1', [req.params.userId])).rows[0]
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' })
  const id = randomUUID()
  await query('INSERT INTO support_messages (id, user_id, sender_id, body) VALUES ($1, $2, $3, $4)', [
    id, req.params.userId, req.user.id, body
  ])
  const row = (await query('SELECT * FROM support_messages WHERE id = $1', [id])).rows[0]
  res.status(201).json({ message: toMessage(row) })
})

export default router
