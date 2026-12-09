# HomeSweetLoc - API Backend

Backend Express + PostgreSQL + JWT pour le site HomeSweetLoc.

## Installation

1. Avoir un serveur PostgreSQL accessible (local, Docker, ou un service managé comme Neon/Supabase/Render).
2. Créer la base de données :
   ```sql
   CREATE DATABASE homesweetloc;
   ```
3. Configurer puis installer :
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Éditer .env : soit DATABASE_URL, soit PGHOST/PGUSER/PGPASSWORD/PGDATABASE/PGPORT
   npm run seed   # crée les tables (si besoin) et insère les données de démo
   npm run dev    # démarre l'API sur http://localhost:3001
   ```

Le schéma des tables est créé automatiquement au démarrage (`initSchema()` dans `src/db.js`), donc `npm run seed` fonctionne aussi sur une base vide.

## Comptes de démonstration (après `npm run seed`)

Mot de passe pour tous les comptes : `password123`

| Email | Rôle |
|---|---|
| sophie.martin@email.com | voyageuse (traveler) |
| thomas.dubois@email.com | hôte (host) |
| amara.ngo@email.com | hôte (host) |
| julien.petit@email.com | hôte (host) |
| admin@homesweetloc.fr | administrateur (admin) |
| contact@voyagescam.cm | partenaire (partner) — agence de voyage, déjà approuvée |

## Rôles

- **traveler** : réserve des hébergements, gère ses favoris et ses réservations.
- **host** : en plus de ce qui précède, gère ses propres annonces (`/api/host/*`) et les réservations reçues.
- **partner** : compte d'entreprise (agence immobilière, hôtel/résidence, transport, agence de voyage, assurance...) avec son propre espace et tableau de bord (`/api/partners/*`), géré et validé par un administrateur.
- **admin** : accès à `/api/admin/*` (utilisateurs, hébergements, réservations, statistiques, avis, versements, réglages, partenaires). Le rôle admin ne peut pas être choisi à l'inscription publique — il est attribué en base (ou via `PATCH /api/admin/users/:id/role` par un autre admin).

## Validation des hôtes et des annonces

- Un nouveau compte hôte est créé avec `is_verified = false` : il peut se connecter et créer des annonces, mais un administrateur doit le valider (`PATCH /api/admin/users/:id/verify`) — cela sert surtout d'indicateur dans l'espace admin, aucune action n'est bloquée pour l'hôte en attendant.
- Toute nouvelle annonce créée par un hôte part avec `is_published = false` : elle est visible par l'hôte (espace propriétaire) et l'admin, mais **pas** sur le site public tant qu'un administrateur ne l'a pas publiée (`PATCH /api/admin/properties/:id/publish`). Les hébergements de démonstration (seed) sont publiés par défaut.

## Connexion avec Google / Facebook

Les boutons "Continuer avec Google / Facebook" (page de connexion et d'inscription) sont réellement fonctionnels, mais nécessitent que le propriétaire du site enregistre une application auprès de chaque fournisseur :

1. **Google** : créer un projet sur [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → "Créer des identifiants" → "ID client OAuth 2.0" → type "Application Web" → ajouter l'URL du site (ex. `http://localhost:5173` en dev) dans "Origines JavaScript autorisées". Copier le Client ID obtenu dans `VITE_GOOGLE_CLIENT_ID` (fichier `.env` à la racine du projet frontend).
2. **Facebook** : créer une app sur [Facebook for Developers](https://developers.facebook.com/apps/) → ajouter le produit "Connexion Facebook" → dans ses réglages, ajouter le domaine du site. Copier l'App ID dans `VITE_FACEBOOK_APP_ID`.
3. Tant que ces variables ne sont pas renseignées, les boutons restent visibles mais désactivés, avec un message l'expliquant — ils ne simulent jamais une connexion qui n'a pas réellement eu lieu.

Fonctionnement technique :
- Le frontend charge le SDK officiel du fournisseur (Google Identity Services / Facebook SDK, via leurs CDN) et obtient un jeton d'accès directement depuis une fenêtre de connexion Google/Facebook.
- Ce jeton est envoyé à `POST /api/auth/google` ou `POST /api/auth/facebook`, qui le revérifie lui-même auprès du fournisseur (`https://www.googleapis.com/oauth2/v3/userinfo` ou `https://graph.facebook.com/me`) avant de faire confiance à l'identité annoncée.
- Un compte est créé automatiquement à la première connexion (`account_type = 'traveler'`, `is_verified = true`), ou relié à un compte existant si l'email correspond déjà à un compte email/mot de passe. La colonne `password_hash` est alors `NULL` : ce compte ne peut se connecter que via Google/Facebook (un message explicite l'indique si l'email/mot de passe classique est tenté).
- Les colonnes `google_id` / `facebook_id` (uniques) relient un utilisateur à son identifiant chez le fournisseur.

## Espace partenaires

- L'inscription publique (`POST /api/auth/register`) accepte `accountType: 'partner'` avec en plus `companyName` (requis) et `partnerType` (`agence_immobiliere`, `hotel_residence`, `transport`, `agence_voyage`, `assurance`, `autre`). Un profil `partner_profiles` est créé automatiquement avec `status = 'pending'`.
- Le partenaire gère son profil d'entreprise depuis son propre tableau de bord via `GET/PUT /api/partners/me` (upsert : fonctionne même si le profil n'existe pas encore, par ex. pour un compte promu "partner" par un admin).
- Un administrateur valide ou rejette chaque partenaire (`GET /api/admin/partners`, `PATCH /api/admin/partners/:id/status` — `{ status: 'pending'|'approved'|'rejected' }`), comme pour la vérification des hôtes.

## Commission, revenus et versements

- Le taux de commission est un réglage global (`platform_settings`, 10% par défaut), modifiable par un admin via `PATCH /api/admin/settings`.
- Chaque hôte peut consulter ses revenus (`GET /api/host/earnings` : brut, commission, net, disponible pour versement) et demander un versement (`POST /api/host/payouts`), qu'un admin approuve ou rejette (`PATCH /api/admin/payouts/:id`).

## Disponibilité et annulation

- `POST /api/bookings` refuse automatiquement une réservation si les dates chevauchent une réservation existante (non annulée) sur le même hébergement — pas de double-booking possible.
- Un voyageur peut annuler sa propre réservation (`POST /api/bookings/:id/cancel`) tant qu'elle n'est pas déjà annulée et que l'arrivée est à plus de 24h ; si elle était payée, la réservation passe en `refund_status = 'requested'` pour qu'un admin confirme le remboursement (`PATCH /api/admin/bookings/:id/refund`).

## Réservation instantanée vs demande de réservation

- Chaque hébergement a un champ `instant_book` (`true` par défaut) : le voyageur peut alors réserver et payer immédiatement, comme c'était déjà le cas.
- Si l'hôte désactive la réservation instantanée (`instantBook: false`), la réservation reste `status = 'pending'` et **le paiement est refusé côté serveur** tant que l'hôte ne l'a pas confirmée (`PATCH /api/host/bookings/:id` avec `{ status: 'confirmed' }`). Le voyageur peut alors payer depuis son tableau de bord.

## Calendrier de disponibilités

- En plus des réservations, un hôte peut bloquer manuellement des périodes sur un hébergement (travaux, usage personnel...) via `property_blocked_dates`.
- Ces périodes sont prises en compte à la fois dans la recherche publique (un hébergement bloqué sur les dates demandées n'apparaît pas dans les résultats) et pourraient l'être dans la création de réservation.

## Messagerie voyageur ↔ hôte

- Un voyageur peut poser une question sur un hébergement avant de réserver (fil de discussion par hébergement + voyageur), et l'hôte peut y répondre depuis son espace propriétaire.

## Paiement (Mobile Money + carte) — simulateur

Aucun vrai prestataire de paiement n'est branché : `src/routes/payments.js` contient un **simulateur** qui imite la réponse d'un prestataire (MTN MoMo, Orange Money, carte bancaire), pour pouvoir brancher plus tard un vrai prestataire (CinetPay, Notch Pay, Stripe...) sans changer le reste de l'app.

- Un numéro Mobile Money se terminant par `0000` → échec simulé (solde insuffisant).
- Un numéro de carte se terminant par `0000` → échec simulé (carte refusée).
- Tout le reste → succès simulé.

Une réservation est créée avec `status = 'pending'` et `payment_status = 'unpaid'`. Elle ne passe à `status = 'confirmed'` / `payment_status = 'paid'` qu'après un paiement réussi via `POST /api/payments`.

## Routes principales

### Auth
- `POST /api/auth/register` — créer un compte (traveler, host ou partner — `companyName`/`partnerType` requis si partner)
- `POST /api/auth/login` — se connecter
- `POST /api/auth/google` — connexion/inscription via Google (`{ accessToken }`, voir section dédiée ci-dessus)
- `POST /api/auth/facebook` — connexion/inscription via Facebook (`{ accessToken }`)
- `GET  /api/auth/me` — profil courant (Bearer token)

### Hébergements (public)
- `GET  /api/properties` — liste (filtres : `location`, `type`, `minPrice`, `maxPrice`, `guests`, `bedrooms` (minimum), `rentalType`: `short_term`|`long_term`, `amenities` (liste séparée par des virgules, tous requis), `checkIn`/`checkOut` (n'affiche que les hébergements réellement disponibles sur ces dates, réservations et périodes bloquées exclues))
- `GET  /api/properties/:id` — détail (inclut `rentalType`, `instantBook`, note/avis calculés en direct à partir des avis réels)

### Favoris (Bearer token)
- `GET  /api/favorites`
- `POST /api/favorites/:id`
- `DELETE /api/favorites/:id`

### Réservations (Bearer token)
- `GET  /api/bookings/mine`
- `POST /api/bookings` — crée une réservation en attente de paiement (refusée avec 409 si les dates chevauchent une réservation existante)
- `POST /api/bookings/:id/cancel` — annulation par le voyageur (sous conditions : pas déjà annulée, plus de 24h avant l'arrivée)

### Paiement (Bearer token)
- `POST /api/payments` — `{ bookingId, provider: 'mtn_momo'|'orange_money'|'card', phone?, card? }` (refusé si l'hébergement n'est pas en réservation instantanée et que l'hôte n'a pas encore confirmé)
- `GET  /api/payments/booking/:bookingId` — dernier paiement d'une réservation

### Messagerie (Bearer token)
- `GET  /api/messages/:propertyId/mine` — fil de discussion du voyageur connecté sur cet hébergement
- `POST /api/messages/:propertyId/mine` — `{ body }`, envoie un message à l'hôte

### Espace hôte (Bearer token, rôle host ou admin)
- `GET/POST /api/host/properties` — une nouvelle annonce part non publiée (`isPublished: false`) jusqu'à validation admin ; `instantBook` (bool, défaut `true`) configurable
- `PUT/DELETE /api/host/properties/:id`
- `GET /api/host/bookings`
- `PATCH /api/host/bookings/:id` — `{ status: 'confirmed'|'cancelled' }` (confirmation requise avant paiement si `instantBook` est désactivé)
- `GET /api/host/earnings` — revenus bruts/commission/net/disponible pour versement
- `GET /api/host/payouts` / `POST /api/host/payouts` — `{ amount }`
- `GET/POST /api/host/properties/:id/blocked-dates` / `DELETE /api/host/properties/:id/blocked-dates/:blockedId` — calendrier de disponibilités (périodes bloquées manuellement)
- `GET /api/host/messages` — liste des fils de discussion (un par hébergement + voyageur) avec le dernier message
- `GET/POST /api/host/messages/:propertyId/:travelerId` — lire/répondre à un fil

### Espace partenaire (Bearer token, rôle partner ou admin)
- `GET /api/partners/me` — profil d'entreprise du partenaire connecté (`null` si pas encore créé)
- `PUT /api/partners/me` — crée ou met à jour le profil (`companyName`, `partnerType`, `description`, `phone`, `website`, `logoUrl`)

### Avis clients (public en lecture, Bearer token pour poster)
- `GET  /api/properties/:propertyId/reviews`
- `POST /api/properties/:propertyId/reviews` — `{ rating: 1-5, comment }` (un avis par voyageur et par hébergement, renvoyer un nouvel avis met à jour le précédent)

### Espace admin (Bearer token, rôle admin)
- `GET /api/admin/stats` — inclut `pendingProperties`, `pendingHosts`, `pendingPayouts`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/role`
- `PATCH /api/admin/users/:id/verify` — `{ isVerified }` (validation d'un compte hôte)
- `DELETE /api/admin/users/:id`
- `GET/DELETE /api/admin/properties/:id`
- `PATCH /api/admin/properties/:id/featured`
- `PATCH /api/admin/properties/:id/publish` — `{ isPublished }`
- `GET /api/admin/bookings` — inclut `refundStatus`
- `PATCH /api/admin/bookings/:id/refund` — marque un remboursement comme effectué
- `GET/PATCH /api/admin/settings` — `{ commissionRate }` (0 à 100)
- `GET /api/admin/payouts` / `PATCH /api/admin/payouts/:id` — `{ status: 'paid'|'rejected' }`
- `GET/DELETE /api/admin/reviews/:id` — modération des avis
- `GET /api/admin/partners` — liste des comptes partenaires (profil + coordonnées)
- `PATCH /api/admin/partners/:id/status` — `{ status: 'pending'|'approved'|'rejected' }`

Le total d'une réservation est toujours recalculé côté serveur à partir du prix réel de l'hébergement — jamais fait confiance au montant envoyé par le client.
