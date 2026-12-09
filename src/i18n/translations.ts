// Dictionnaire de traduction FR/EN. Couvre l'ossature partagée du site
// (en-tête, pied de page) et les textes clés de la page d'accueil, comme
// première étape d'un site multilingue — voir LanguageContext.tsx.
export type Language = 'fr' | 'en'

export const translations = {
  fr: {
    nav: {
      home: 'Accueil',
      about: 'À propos',
      properties: 'Hébergements',
      services: 'Nos services',
      destinations: 'Destinations',
      travel: 'Voyages',
      travelInsurance: 'Assurance voyage',
      contact: 'Contact',
      bookNow: 'Réserver',
      listProperty: 'Publier mon bien',
      login: 'Connexion',
      register: "S'inscrire",
    },
    topbar: {
      tagline: 'REAL ESTATE | TRAVEL | PROPERTY MANAGEMENT',
      slogan: 'Discover Comfort. Experience Excellence.',
    },
    home: {
      heroTitlePrefix: 'Votre',
      heroTitleHighlight: 'hébergement parfait',
      heroTitleSuffix: 'vous attend',
      heroSubtitle:
        "Découvrez des milliers d'hébergements uniques, des appartements cosy aux villas de luxe, pour des séjours inoubliables au Cameroun et à l'international.",
      exploreCta: 'Explorer les hébergements',
      learnMoreCta: 'En savoir plus',
    },
    footer: {
      tagline: "Votre plateforme de confiance pour trouver l'hébergement parfait. Des milliers de propriétés vérifiées vous attendent.",
    },
  },
  en: {
    nav: {
      home: 'Home',
      about: 'About Us',
      properties: 'Properties',
      services: 'Our Services',
      destinations: 'Destinations',
      travel: 'Travel',
      travelInsurance: 'Travel Insurance',
      contact: 'Contact Us',
      bookNow: 'Book Now',
      listProperty: 'List Your Property',
      login: 'Login',
      register: 'Sign up',
    },
    topbar: {
      tagline: 'REAL ESTATE | TRAVEL | PROPERTY MANAGEMENT',
      slogan: 'Discover Comfort. Experience Excellence.',
    },
    home: {
      heroTitlePrefix: 'Your',
      heroTitleHighlight: 'perfect stay',
      heroTitleSuffix: 'is waiting',
      heroSubtitle:
        'Discover thousands of unique properties, from cozy apartments to luxury villas, for unforgettable stays in Cameroon and worldwide.',
      exploreCta: 'Explore properties',
      learnMoreCta: 'Learn more',
    },
    footer: {
      tagline: 'Your trusted platform for finding the perfect stay. Thousands of verified properties are waiting for you.',
    },
  },
} satisfies Record<Language, Record<string, Record<string, string>>>
