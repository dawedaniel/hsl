import { Router } from 'express'
import { query } from '../db.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

const PARTNER_TYPES = ['agence_immobiliere', 'hotel_residence', 'transport', 'agence_voyage', 'assurance', 'autre']

function toPublicProfile(row) {
  if (!row) return null
  return {
    id: row.id,
    companyName: row.company_name,
    partnerType: row.partner_type,
    description: row.description,
    phone: row.phone,
    website: row.website,
    logoUrl: row.logo_url,
    status: row.status,
    createdAt: row.created_at
  }
}

// Espace partenaire : accès réservé aux comptes "partner" (ou admin, pour debug).
router.use(requireAuth, requireRole('partner', 'admin'))

// Renvoie le profil d'entreprise du partenaire connecté, ou null s'il n'a
// pas encore été créé (ex. compte promu "partner" par un admin).
router.get('/me', async (req, res) => {
  const result = await query('SELECT * FROM partner_profiles WHERE id = $1', [req.user.id])
  res.json({ profile: toPublicProfile(result.rows[0]) })
})

// Crée ou met à jour le profil d'entreprise (upsert), pour fonctionner même
// si aucune ligne n'existe encore (ex. compte "partner" créé/promu par un admin).
router.put('/me', async (req, res) => {
  const { companyName, partnerType, description, phone, website, logoUrl } = req.body || {}

  if (!companyName) {
    return res.status(400).json({ error: "Le nom de l'entreprise est requis." })
  }

  const safePartnerType = PARTNER_TYPES.includes(partnerType) ? partnerType : 'autre'

  const result = await query(
    `INSERT INTO partner_profiles (id, company_name, partner_type, description, phone, website, logo_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET
       company_name = EXCLUDED.company_name,
       partner_type = EXCLUDED.partner_type,
       description = EXCLUDED.description,
       phone = EXCLUDED.phone,
       website = EXCLUDED.website,
       logo_url = EXCLUDED.logo_url
     RETURNING *`,
    [req.user.id, companyName, safePartnerType, description || null, phone || null, website || null, logoUrl || null]
  )

  res.json({ profile: toPublicProfile(result.rows[0]) })
})

export default router
