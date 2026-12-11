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

    -- ===================================================================
    -- Extensions : voyage tout-en-un, fidélité, extranet établissements.
    -- Toutes les modifications sont additives (IF NOT EXISTS) pour pouvoir
    -- être appliquées sur une base existante sans perte de données.
    -- ===================================================================

    -- Conditions et plans tarifaires d'un hébergement.
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS free_cancellation BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS non_refundable_discount INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS loyalty_eligible BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS breakfast_perk BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS payment_methods TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS ical_import_url TEXT;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS ical_token TEXT;
    ALTER TABLE properties ADD COLUMN IF NOT EXISTS ical_last_sync TIMESTAMPTZ;

    -- Origine d'une période bloquée : saisie manuelle ou synchronisation iCal.
    ALTER TABLE property_blocked_dates ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual';

    -- Profil d'hôte (présentation publique).
    ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;

    -- Détail tarifaire, plan choisi et suivi de la réservation.
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS rate_plan TEXT NOT NULL DEFAULT 'flexible';
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS discount_details TEXT;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS perks TEXT[] NOT NULL DEFAULT '{}';
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reference TEXT;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS modified_at TIMESTAMPTZ;

    -- Réponse de l'établissement à un avis.
    ALTER TABLE reviews ADD COLUMN IF NOT EXISTS host_reply TEXT;
    ALTER TABLE reviews ADD COLUMN IF NOT EXISTS host_reply_at TIMESTAMPTZ;

    -- Promotions / offres / remises définies par l'établissement.
    CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      discount_percent INTEGER NOT NULL CHECK (discount_percent BETWEEN 1 AND 90),
      start_date DATE NOT NULL,
      end_date DATE NOT NULL CHECK (end_date > start_date),
      min_nights INTEGER NOT NULL DEFAULT 1,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Catalogue voyage : vols, locations de voitures, taxis aéroport,
    -- attractions/activités. Publié par l'admin ou par un partenaire.
    CREATE TABLE IF NOT EXISTS travel_offers (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL CHECK (kind IN ('flight', 'car', 'taxi', 'attraction')),
      provider_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      city TEXT NOT NULL,
      destination TEXT,
      depart_time TEXT,
      arrive_time TEXT,
      duration_minutes INTEGER,
      price INTEGER NOT NULL CHECK (price > 0),
      capacity INTEGER NOT NULL DEFAULT 1,
      category TEXT,
      description TEXT,
      image TEXT,
      free_cancellation BOOLEAN NOT NULL DEFAULT TRUE,
      skip_the_line BOOLEAN NOT NULL DEFAULT FALSE,
      flexible_dropoff BOOLEAN NOT NULL DEFAULT FALSE,
      loyalty_eligible BOOLEAN NOT NULL DEFAULT FALSE,
      rating DOUBLE PRECISION NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS travel_bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      offer_id TEXT NOT NULL REFERENCES travel_offers(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE,
      quantity INTEGER NOT NULL DEFAULT 1,
      pickup_location TEXT,
      dropoff_location TEXT,
      details TEXT,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'failed')),
      refund_status TEXT NOT NULL DEFAULT 'none' CHECK (refund_status IN ('none', 'requested', 'refunded')),
      payment_provider TEXT,
      reference TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      cancelled_at TIMESTAMPTZ
    );

    -- Alertes de prix sur un trajet aérien.
    CREATE TABLE IF NOT EXISTS price_alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      max_price INTEGER NOT NULL CHECK (max_price > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Billets d'avion réservés en temps réel via Duffel.
    CREATE TABLE IF NOT EXISTS flight_orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      duffel_order_id TEXT NOT NULL UNIQUE,
      booking_reference TEXT,
      offer_id TEXT NOT NULL,
      amount TEXT NOT NULL,
      currency TEXT NOT NULL,
      payment_provider TEXT NOT NULL,
      itinerary JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Messagerie avec l'assistance (un fil par utilisateur).
    CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- Équipe d'un établissement : droits d'accès par rôle.
    CREATE TABLE IF NOT EXISTS host_team_members (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      member_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      permissions TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (owner_id, member_id)
    );

    -- Clés d'API pour la connexion d'un channel manager.
    CREATE TABLE IF NOT EXISTS host_api_keys (
      id TEXT PRIMARY KEY,
      host_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_used_at TIMESTAMPTZ
    );

    -- Inscriptions à la newsletter (formulaire du pied de page).
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      language TEXT NOT NULL DEFAULT 'fr',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      unsubscribed_at TIMESTAMPTZ
    );
    -- Jeton secret du lien de désinscription (un par inscrit).
    ALTER TABLE newsletter_subscribers ADD COLUMN IF NOT EXISTS unsubscribe_token TEXT UNIQUE;
    UPDATE newsletter_subscribers
      SET unsubscribe_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
      WHERE unsubscribe_token IS NULL;
  `)

  const { seedTravelOffersIfEmpty } = await import('./travelSeed.js')
  await seedTravelOffersIfEmpty()
}

export default pool
