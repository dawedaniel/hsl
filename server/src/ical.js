import { randomUUID } from 'crypto'
import { query } from './db.js'

// --- Export : calendrier iCal des indisponibilités d'un hébergement --------
// (réservations non annulées + périodes bloquées), à coller dans un autre
// site de réservation ou un channel manager pour éviter le double-booking.
// Les colonnes DATE sont renvoyées par pg à minuit heure locale : on lit donc
// les composantes locales (et non UTC) pour ne pas décaler d'un jour.
const pad = (n) => String(n).padStart(2, '0')
const icsDate = (d) => {
  const x = new Date(d)
  return `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}`
}

export async function buildIcs(propertyId) {
  const [property, bookings, blocked] = await Promise.all([
    query('SELECT id, title FROM properties WHERE id = $1', [propertyId]),
    query(`SELECT id, check_in, check_out FROM bookings WHERE property_id = $1 AND status != 'cancelled'`, [propertyId]),
    query('SELECT id, start_date, end_date FROM property_blocked_dates WHERE property_id = $1', [propertyId]),
  ])
  const title = property.rows[0]?.title || 'HomeSweetLoc'
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const events = [
    ...bookings.rows.map((b) => ({ uid: `booking-${b.id}`, start: b.check_in, end: b.check_out, summary: 'Réservé (HomeSweetLoc)' })),
    ...blocked.rows.map((b) => ({ uid: `blocked-${b.id}`, start: b.start_date, end: b.end_date, summary: 'Indisponible' })),
  ]
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HomeSweetLoc//Calendrier//FR',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${title.replace(/[\r\n,;]/g, ' ')}`,
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.uid}@homesweetloc`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(e.start)}`,
      `DTEND;VALUE=DATE:${icsDate(e.end)}`,
      `SUMMARY:${e.summary}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
  return lines.join('\r\n') + '\r\n'
}

// --- Import : lecture d'un calendrier iCal externe -------------------------
function parseIcsDate(value) {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim())
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null
}

export function parseIcsEvents(text) {
  // Dépliage des lignes longues (RFC 5545 : une ligne commençant par un
  // espace prolonge la précédente).
  const unfolded = text.replace(/\r?\n[ \t]/g, '')
  const events = []
  let current = null
  for (const raw of unfolded.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === 'BEGIN:VEVENT') current = {}
    else if (line === 'END:VEVENT') {
      if (current?.start) {
        const start = current.start
        let end = current.end
        if (!end || end <= start) {
          const d = new Date(start)
          d.setUTCDate(d.getUTCDate() + 1)
          end = d.toISOString().slice(0, 10)
        }
        events.push({ start, end })
      }
      current = null
    } else if (current) {
      const idx = line.indexOf(':')
      if (idx === -1) continue
      const key = line.slice(0, idx).split(';')[0].toUpperCase()
      const value = line.slice(idx + 1)
      if (key === 'DTSTART') current.start = parseIcsDate(value)
      if (key === 'DTEND') current.end = parseIcsDate(value)
    }
  }
  return events
}

// Remplace les périodes importées précédemment par celles du calendrier
// externe ; les périodes bloquées à la main ne sont jamais touchées.
export async function syncIcalForProperty(propertyId) {
  const row = (await query('SELECT ical_import_url FROM properties WHERE id = $1', [propertyId])).rows[0]
  const url = row?.ical_import_url
  if (!url) throw new Error("Aucune URL iCal d'import n'est configurée.")

  // Garde-fou : on ne laisse pas le serveur appeler des adresses internes.
  let parsed
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('URL iCal invalide.')
  }
  const host = parsed.hostname.toLowerCase()
  if (
    !['http:', 'https:'].includes(parsed.protocol) ||
    host === 'localhost' || host.endsWith('.local') || host === '0.0.0.0' || host.startsWith('[') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
  ) {
    throw new Error('Cette adresse de calendrier n\'est pas autorisée.')
  }

  let text
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    text = await response.text()
  } catch (err) {
    throw new Error(`Impossible de récupérer le calendrier (${err.message}).`)
  }
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error("Le lien ne renvoie pas un calendrier iCal valide.")

  const today = new Date().toISOString().slice(0, 10)
  const events = parseIcsEvents(text).filter((e) => e.end >= today)

  await query(`DELETE FROM property_blocked_dates WHERE property_id = $1 AND source = 'ical'`, [propertyId])
  for (const e of events) {
    await query(
      `INSERT INTO property_blocked_dates (id, property_id, start_date, end_date, source) VALUES ($1, $2, $3, $4, 'ical')`,
      [randomUUID(), propertyId, e.start, e.end]
    )
  }
  await query('UPDATE properties SET ical_last_sync = now() WHERE id = $1', [propertyId])
  return events.length
}
