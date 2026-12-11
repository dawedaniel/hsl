import 'dotenv/config'
import express from 'express'
// Fait en sorte que les erreurs levées dans des gestionnaires de route async
// (y compris les rejets de promesses des requêtes PostgreSQL) soient bien
// transmises au middleware d'erreur ci-dessous, au lieu de rester bloquées.
import 'express-async-errors'
import cors from 'cors'
import { initSchema } from './db.js'
import authRoutes from './routes/auth.js'
import propertiesRoutes from './routes/properties.js'
import favoritesRoutes from './routes/favorites.js'
import bookingsRoutes from './routes/bookings.js'
import paymentsRoutes from './routes/payments.js'
import hostRoutes from './routes/host.js'
import adminRoutes from './routes/admin.js'
import reviewsRoutes from './routes/reviews.js'
import partnersRoutes from './routes/partners.js'
import messagesRoutes from './routes/messages.js'
import travelRoutes from './routes/travel.js'
import flightsRoutes from './routes/flights.js'
import supportRoutes from './routes/support.js'
import newsletterRoutes from './routes/newsletter.js'
import { channelRouter, icalRouter } from './routes/channel.js'
import { requireAuth } from './middleware/auth.js'
import { getLoyalty } from './loyalty.js'

const app = express()
const PORT = process.env.PORT || 3001
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/properties', propertiesRoutes)
app.use('/api/favorites', favoritesRoutes)
app.use('/api/bookings', bookingsRoutes)
app.use('/api/payments', paymentsRoutes)
app.use('/api/host', hostRoutes)
app.use('/api/partners', partnersRoutes)
app.use('/api/messages', messagesRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/properties/:propertyId/reviews', reviewsRoutes)
app.use('/api/travel', travelRoutes)
app.use('/api/flights', flightsRoutes)
app.use('/api/support', supportRoutes)
app.use('/api/newsletter', newsletterRoutes)
app.use('/api/channel', channelRouter)
app.use('/api/ical', icalRouter)
app.get('/api/loyalty/me', requireAuth, async (req, res) => {
  res.json({ loyalty: await getLoyalty(req.user.id) })
})

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' })
})

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Erreur interne du serveur.' })
})

async function start() {
  await initSchema()
  app.listen(PORT, () => {
    console.log(`API HomeSweetLoc en écoute sur http://localhost:${PORT}`)
    console.log(`CORS autorisé pour : ${CLIENT_ORIGIN}`)
  })
}

start().catch((err) => {
  console.error('Impossible de démarrer le serveur :', err)
  process.exit(1)
})
