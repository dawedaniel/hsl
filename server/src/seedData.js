// Les "hôtes" sont de vrais comptes utilisateurs (account_type = 'host'),
// afin qu'ils puissent se connecter et gérer leurs propres annonces depuis
// l'espace propriétaire. Le mot de passe de démo est le même pour tous :
// voir seed.js (DEMO_PASSWORD).

export const demoUsers = [
  {
    email: 'sophie.martin@email.com',
    firstName: 'Sophie',
    lastName: 'Martin',
    accountType: 'traveler'
  },
  {
    email: 'thomas.dubois@email.com',
    firstName: 'Thomas',
    lastName: 'Dubois',
    accountType: 'host',
    avatar: 'https://i.pravatar.cc/150?img=12',
    responseRate: 95,
    rating: 4.7,
    reviewCount: 134,
    isSuperhost: true
  },
  {
    email: 'amara.ngo@email.com',
    firstName: 'Amara',
    lastName: 'Ngo',
    accountType: 'host',
    avatar: 'https://i.pravatar.cc/150?img=25',
    responseRate: 90,
    rating: 4.6,
    reviewCount: 68,
    isSuperhost: false
  },
  {
    email: 'julien.petit@email.com',
    firstName: 'Julien',
    lastName: 'Petit',
    accountType: 'host',
    avatar: 'https://i.pravatar.cc/150?img=33',
    responseRate: 99,
    rating: 4.9,
    reviewCount: 187,
    isSuperhost: true
  },
  {
    email: 'admin@homesweetloc.fr',
    firstName: 'Admin',
    lastName: 'HomeSweetLoc',
    accountType: 'admin',
    avatar: 'https://i.pravatar.cc/150?img=50',
    responseRate: 100,
    rating: 5,
    reviewCount: 0,
    isSuperhost: false
  },
  {
    email: 'contact@voyagescam.cm',
    firstName: 'Nadia',
    lastName: 'Fotso',
    accountType: 'partner',
    partnerProfile: {
      companyName: 'VoyagesCam',
      partnerType: 'agence_voyage',
      description: "Agence de voyage spécialisée dans les séjours combinés hébergement + excursions au Cameroun.",
      phone: '+237 699 11 22 33',
      website: 'https://voyagescam.example.com',
      status: 'approved'
    }
  }
]

export const properties = [
  {
    id: 'prop-1',
    title: 'Villa de luxe avec piscine à débordement',
    description: "Magnifique villa contemporaine offrant une vue imprenable sur la mer. Idéale pour des vacances en famille ou entre amis, elle dispose d'une piscine à débordement, d'un grand jardin paysager et d'une terrasse ensoleillée pour profiter pleinement de l'extérieur.",
    type: 'villa',
    location: 'Douala, Cameroun',
    price: 185000,
    rating: 4.9,
    reviewCount: 124,
    guests: 8,
    bedrooms: 4,
    beds: 5,
    bathrooms: 3,
    featured: true,
    rentalType: 'both',
    hostEmail: 'thomas.dubois@email.com',
    images: [
      'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg',
      'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg',
      'https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Piscine privée', 'Parking privé', 'Climatisation', 'Cuisine équipée', 'Petit-déjeuner inclus'],
    rules: ['Non-fumeur', 'Pas de fêtes ni événements', "Animaux non admis", 'Arrivée après 15h']
  },
  {
    id: 'prop-2',
    title: 'Appartement moderne au cœur de la ville',
    description: "Appartement élégant et récemment rénové, situé à deux pas des principales attractions et commerces. Parfait pour un séjour professionnel ou touristique, avec tout le confort moderne nécessaire.",
    type: 'apartment',
    location: 'Yaoundé, Cameroun',
    price: 65000,
    rating: 4.7,
    reviewCount: 89,
    guests: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1,
    featured: true,
    rentalType: 'short_term',
    hostEmail: 'amara.ngo@email.com',
    images: [
      'https://images.pexels.com/photos/1571459/pexels-photo-1571459.jpeg',
      'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg',
      'https://images.pexels.com/photos/1457847/pexels-photo-1457847.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Climatisation', 'Cuisine équipée', 'Ascenseur', 'Télévision'],
    rules: ['Non-fumeur', 'Calme après 22h', 'Arrivée après 14h']
  },
  {
    id: 'prop-3',
    title: 'Bungalow cosy en bord de plage',
    description: "Un petit coin de paradis les pieds dans le sable. Ce bungalow chaleureux vous offre une expérience authentique avec un accès direct à la plage et un coucher de soleil inoubliable chaque soir.",
    type: 'bungalow',
    location: 'Kribi, Cameroun',
    price: 48000,
    rating: 4.8,
    reviewCount: 156,
    guests: 3,
    bedrooms: 1,
    beds: 2,
    bathrooms: 1,
    featured: true,
    rentalType: 'short_term',
    hostEmail: 'julien.petit@email.com',
    images: [
      'https://images.pexels.com/photos/338504/pexels-photo-338504.jpeg',
      'https://images.pexels.com/photos/1174732/pexels-photo-1174732.jpeg',
      'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Accès direct à la plage', 'Parking privé', 'Terrasse', 'Petit-déjeuner inclus'],
    rules: ['Non-fumeur', "Animaux non admis", 'Arrivée après 16h']
  },
  {
    id: 'prop-4',
    title: 'Loft design avec terrasse panoramique',
    description: "Loft au design soigné offrant des volumes généreux et une terrasse avec vue panoramique sur la ville. Décoration contemporaine et équipements haut de gamme pour un séjour mémorable.",
    type: 'loft',
    location: 'Douala, Cameroun',
    price: 95000,
    rating: 4.6,
    reviewCount: 72,
    guests: 5,
    bedrooms: 2,
    beds: 3,
    bathrooms: 2,
    featured: false,
    rentalType: 'both',
    hostEmail: 'thomas.dubois@email.com',
    images: [
      'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg',
      'https://images.pexels.com/photos/439391/pexels-photo-439391.jpeg',
      'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Climatisation', 'Parking privé', 'Terrasse', 'Cuisine équipée'],
    rules: ['Non-fumeur', 'Pas de fêtes ni événements', 'Arrivée après 15h']
  },
  {
    id: 'prop-5',
    title: 'Maison traditionnelle rénovée',
    description: "Maison au charme authentique entièrement rénovée, alliant matériaux traditionnels et confort moderne. Jardin privatif et ambiance chaleureuse pour un séjour reposant en famille.",
    type: 'house',
    location: 'Bafoussam, Cameroun',
    price: 52000,
    rating: 4.5,
    reviewCount: 41,
    guests: 6,
    bedrooms: 3,
    beds: 4,
    bathrooms: 2,
    featured: false,
    rentalType: 'long_term',
    instantBook: false,
    hostEmail: 'amara.ngo@email.com',
    images: [
      'https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg',
      'https://images.pexels.com/photos/271743/pexels-photo-271743.jpeg',
      'https://images.pexels.com/photos/276625/pexels-photo-276625.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Parking privé', 'Jardin privé', 'Cuisine équipée', 'Petit-déjeuner inclus', 'Animaux admis', 'Accessible PMR'],
    rules: ['Non-fumeur', "Animaux admis sur demande", 'Arrivée après 14h']
  },
  {
    id: 'prop-6',
    title: 'Studio élégant proche du centre',
    description: "Studio compact et fonctionnel, idéalement situé pour explorer la ville à pied. Literie confortable et kitchenette entièrement équipée pour un séjour pratique, seul ou en couple.",
    type: 'studio',
    location: 'Yaoundé, Cameroun',
    price: 32000,
    rating: 4.4,
    reviewCount: 58,
    guests: 2,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    featured: false,
    rentalType: 'long_term',
    hostEmail: 'julien.petit@email.com',
    images: [
      'https://images.pexels.com/photos/1571468/pexels-photo-1571468.jpeg',
      'https://images.pexels.com/photos/271795/pexels-photo-271795.jpeg',
      'https://images.pexels.com/photos/276671/pexels-photo-276671.jpeg'
    ],
    amenities: ['Wi-Fi gratuit', 'Climatisation', 'Kitchenette équipée', 'Télévision'],
    rules: ['Non-fumeur', 'Calme après 22h', 'Arrivée après 13h']
  }
]
