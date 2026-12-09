import pg from 'pg'
import 'dotenv/config'

const { Pool } = pg

// Connexion PostgreSQL : soit via DATABASE_URL (Heroku/Render/Neon...),
// soit via les variables PGHOST/PGUSER/PGPASSWORD/PGDATABASE/PGPORT classiques.
export const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT) || 5432,
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres',
        database: process.env.PGDATABASE || 'homesweetloc',
      }
)

export async function query(text, params) {
  return pool.query(text, params)
}

export async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      account_type TEXT NOT NULL DEFAULT 'traveler'
        CHECK (account_type IN ('traveler', 'host', 'admin', 'partner')),
      avatar TEXT,
      response_rate INTEGER DEFAULT 100,
      rating DOUBLE PRECISION DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      is_superhost BOOLEAN DEFAULT FALSE,
      is_verified BOOLEAN NOT NULL DEFAULT FALSE,
      google_id TEXT UNIQUE,
      facebook_id TEXT UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Si la table "users" existait déjà (avant l'ajout du rôle "partner"),
    -- on élargit la contrainte CHECK pour l'accepter sans tout recréer.
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_account_type_check;
    ALTER TABLE users ADD CONSTRAINT users_account_type_check
      CHECK (account_type IN ('traveler', 'host', 'admin', 'partner'));

    -- Connexion sociale (Google / Facebook) : un compte créé ainsi n'a pas
    -- de mot de passe local, et peut être relié par email à un compte
    -- préexistant créé via email/mot de passe classique.
    ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS facebook_id TEXT UNIQUE;

    -- Profil d'une entreprise partenaire (agence immobilière, hôtel,
    -- transport, agence de voyage, assurance...), en relation 1:1 avec un
    -- compte utilisateur de type "partner". Statut validé par un admin,
    -- comme la vérification des hôtes.
    CREATE TABLE IF NOT EXISTS partner_profiles (
      id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      company_name TEXT NOT NULL,
      partner_type TEXT NOT NULL DEFAULT 'autre'
        CHECK (partner_type IN ('agence_immobiliere', 'hotel_residence', 'transport', 'agence_voyage', 'assurance', 'autre')),
      description TEXT,
      phone TEXT,
      website TEXT,
      logo_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      type TEXT NOT NULL,
      location TEXT NOT NULL,
      price INTEGER NOT NULL,
      rating DOUBLE PRECISION DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      guests INTEGER NOT NULL,
      bedrooms INTEGER NOT NULL,
      beds INTEGER NOT NULL,
      bathrooms INTEGER NOT NULL,
      featured BOOLEAN DEFAULT FALSE,
      rental_type TEXT NOT NULL DEFAULT 'both'
        CHECK (rental_type IN ('short_term', 'long_term', 'both')),
      is_published BOOLEAN NOT NULL DEFAULT FALSE,
      -- Réservation instantanée (défaut) : le voyageur paie directement.
      -- Si false, la réservation reste "pending" tant que l'hôte ne l'a
      -- pas confirmée (demande de réservation classique).
      instant_book BOOLEAN NOT NULL DEFAULT TRUE,
      host_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Périodes bloquées manuellement par l'hôte (calendrier de
    -- disponibilités), en plus des réservations déjà existantes.
    CREATE TABLE IF NOT EXISTS property_blocked_dates (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL CHECK (end_date > start_date),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS property_images (
      id SERIAL PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS property_amenities (
      id SERIAL PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS property_rules (
      id SERIAL PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      rule TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, property_id)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      check_in DATE NOT NULL,
      check_out DATE NOT NULL,
      guests INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      service_fee INTEGER NOT NULL,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'cancelled')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid'
        CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed')),
      refund_status TEXT NOT NULL DEFAULT 'none'
        CHECK (refund_status IN ('none', 'requested', 'refunded')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (property_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL CHECK (provider IN ('mtn_momo', 'orange_money', 'card')),
      phone TEXT,
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XAF',
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'succeeded', 'failed')),
      provider_reference TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Réglages globaux de la plateforme (une seule ligne, id = 1). Pour
    -- l'instant : le taux de commission prélevé par HomeSweetLoc sur les
    -- réservations payées, configurable depuis l'espace admin.
    CREATE TABLE IF NOT EXISTS platform_settings (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      commission_rate NUMERIC NOT NULL DEFAULT 10 CHECK (commission_rate >= 0 AND commission_rate <= 100)
    );

    INSERT INTO platform_settings (id, commission_rate)
    VALUES (1, 10)
    ON CONFLICT (id) DO NOTHING;

    -- Demandes de versement des revenus par les propriétaires.
    CREATE TABLE IF NOT EXISTS payouts (
      id TEXT PRIMARY KEY,
      host_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL CHECK (amount > 0),
      status TEXT NOT NULL DEFAULT 'requested'
        CHECK (status IN ('requested', 'paid', 'rejected')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      processed_at TIMESTAMPTZ
    );

    -- Messagerie voyageur <-> hôte, un fil par (hébergement, voyageur).
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      traveler_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `)
}

export default pool
