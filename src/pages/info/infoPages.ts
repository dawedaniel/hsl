// Pages institutionnelles accessibles depuis le pied de page.
// Chaque entrée devient une route (voir App.tsx) rendue par InfoPage.

export interface InfoSection {
  title: string
  content: string
  bullets?: string[]
}

export interface InfoAction {
  label: string
  to: string
}

export interface InfoPageData {
  path: string
  title: string
  intro: string
  sections: InfoSection[]
  actions?: InfoAction[]
}

export const infoPages: InfoPageData[] = [
  {
    path: '/safety',
    title: 'Centre des ressources en matière de sécurité',
    intro: 'Votre sécurité est notre priorité, avant, pendant et après votre séjour. Retrouvez ici nos conseils et les réflexes à adopter.',
    sections: [
      {
        title: 'Avant de réserver',
        content: 'Prenez le temps de vérifier une annonce avant de payer.',
        bullets: [
          "Lisez les avis laissés par les voyageurs précédents et consultez la note de l'hébergement.",
          'Privilégiez les hôtes vérifiés par notre équipe.',
          'Ne payez jamais en dehors de HomeSweetLoc : un hôte qui vous demande un virement direct ou un paiement Mobile Money hors plateforme doit être signalé.'
        ]
      },
      {
        title: 'Pendant votre séjour',
        content: "Gardez toujours à portée de main les coordonnées utiles : l'adresse de votre logement, le numéro de l'hôte (dans votre espace voyageur) et notre assistance joignable 24h/7j.",
        bullets: [
          "Repérez les issues de secours et l'emplacement des extincteurs à votre arrivée.",
          "Signalez immédiatement tout équipement défectueux (gaz, électricité, serrure) à l'hôte et à notre assistance.",
          "En cas d'urgence au Cameroun : police 117, pompiers 118, SAMU 119."
        ]
      },
      {
        title: 'Protection de vos paiements',
        content: "Les paiements effectués sur HomeSweetLoc ne sont reversés à l'hôte qu'après votre arrivée. En cas de problème majeur (logement non conforme ou inaccessible), contactez l'assistance dans les 24h pour être relogé ou remboursé."
      },
      {
        title: 'Arnaques courantes',
        content: 'Méfiez-vous des faux messages se faisant passer pour HomeSweetLoc. Nous ne vous demanderons jamais votre mot de passe, votre code Mobile Money ou le code CVC de votre carte par email, SMS ou WhatsApp.'
      }
    ],
    actions: [
      { label: "Contacter l'assistance", to: '/support' },
      { label: 'Signaler un contenu', to: '/content-guidelines' }
    ]
  },
  {
    path: '/seasonal-offers',
    title: 'Offres de voyage saisonnières',
    intro: "Profitez de tarifs réduits selon la saison : promotions des hôtes, offres de dernière minute et avantages réservés aux membres du Club.",
    sections: [
      {
        title: 'Promotions des hôtes',
        content: "Nos hôtes proposent régulièrement des réductions sur certaines périodes (basse saison, longs séjours, réservations anticipées). Les prix réduits s'affichent directement sur les annonces concernées."
      },
      {
        title: 'Haute saison au Cameroun',
        content: 'Réservez tôt pour les périodes les plus demandées :',
        bullets: [
          'Fêtes de fin d’année et vacances de décembre-janvier.',
          'Vacances scolaires de juillet-août.',
          'Grands événements culturels et sportifs dans les principales villes.'
        ]
      },
      {
        title: 'Avantages membres',
        content: 'Les membres du Club HomeSweetLoc bénéficient de remises supplémentaires sur les hébergements et sur certaines offres de transport et d’activités.'
      }
    ],
    actions: [
      { label: 'Voir les hébergements', to: '/properties' },
      { label: 'Rechercher un vol', to: '/flights' },
      { label: 'Découvrir le Club', to: '/club' }
    ]
  },
  {
    path: '/articles',
    title: 'Articles de voyage',
    intro: 'Conseils, idées de destinations et guides pratiques pour bien préparer votre prochain séjour.',
    sections: [
      {
        title: 'Préparer son voyage au Cameroun',
        content: 'Documents, santé, budget : les essentiels avant le départ.',
        bullets: [
          "Vérifiez les conditions de visa et la validité de votre passeport (6 mois minimum conseillés).",
          'Le certificat de vaccination contre la fièvre jaune est exigé à l’entrée du territoire.',
          'La monnaie est le franc CFA (XAF). Le paiement Mobile Money (MTN, Orange) est très répandu.'
        ]
      },
      {
        title: 'Douala ou Yaoundé : où séjourner ?',
        content: "Douala, capitale économique, est idéale pour les voyages d'affaires et les quartiers animés comme Bonapriso ou Akwa. Yaoundé, capitale politique, plus verte et vallonnée, séduit par son calme et ses quartiers résidentiels comme Bastos."
      },
      {
        title: 'Escapades à ne pas manquer',
        content: 'Quelques idées pour prolonger votre séjour :',
        bullets: [
          'Les plages de Kribi et les chutes de la Lobé.',
          'Limbé, son jardin botanique et le mont Cameroun.',
          "L'Ouest et ses chefferies traditionnelles autour de Bafoussam et Foumban."
        ]
      },
      {
        title: 'Bien choisir son hébergement',
        content: "Appartement meublé pour un long séjour, villa pour un groupe ou studio pour un déplacement court : utilisez les filtres et le comparateur pour trouver le logement adapté, et consultez la carte pour vérifier la proximité de vos lieux de rendez-vous."
      }
    ],
    actions: [
      { label: 'Explorer les destinations', to: '/destinations' },
      { label: 'Comparer des hébergements', to: '/compare' }
    ]
  },
  {
    path: '/business',
    title: 'HomeSweetLoc Business',
    intro: 'Une solution pensée pour les déplacements professionnels : hébergements adaptés au travail, facturation simplifiée et accompagnement dédié.',
    sections: [
      {
        title: 'Pour qui ?',
        content: 'Entreprises, ONG, administrations et organisateurs d’événements qui logent régulièrement des collaborateurs, consultants ou invités.'
      },
      {
        title: 'Ce que nous proposons',
        content: 'Des services adaptés aux voyageurs d’affaires :',
        bullets: [
          'Logements équipés : Wi-Fi, espace de travail, ménage régulier.',
          'Séjours de moyenne et longue durée à tarif négocié.',
          'Factures au nom de votre entreprise pour chaque réservation.',
          'Un interlocuteur dédié pour les réservations de groupe.',
          'Transferts aéroport et location de voitures sur demande.'
        ]
      },
      {
        title: 'Comment ouvrir un compte Business',
        content: 'Contactez notre équipe en précisant le nom de votre structure, le volume de nuitées estimé et les villes concernées. Nous revenons vers vous sous 48h avec une proposition.'
      }
    ],
    actions: [
      { label: 'Contacter l’équipe Business', to: '/contact' },
      { label: 'Taxis aéroport', to: '/airport-taxis' }
    ]
  },
  {
    path: '/accessibility',
    title: 'Déclaration d’accessibilité',
    intro: 'HomeSweetLoc s’engage à rendre son site accessible au plus grand nombre, y compris aux personnes en situation de handicap.',
    sections: [
      {
        title: 'Notre engagement',
        content: 'Nous nous appuyons sur les Règles pour l’accessibilité des contenus Web (WCAG 2.1, niveau AA) comme référence pour la conception et l’évolution du site.'
      },
      {
        title: 'Mesures mises en place',
        content: 'Parmi les efforts en cours :',
        bullets: [
          'Navigation possible au clavier sur les principales pages.',
          'Contrastes de couleurs suffisants pour les textes.',
          'Textes alternatifs pour les images importantes.',
          'Mise en page adaptée aux mobiles et au zoom du navigateur.'
        ]
      },
      {
        title: 'Hébergements accessibles',
        content: 'Les hôtes peuvent indiquer les équipements d’accessibilité de leur logement (accès de plain-pied, ascenseur, salle de bain adaptée). En cas de doute, contactez l’hôte via la messagerie avant de réserver.'
      },
      {
        title: 'Nous signaler un problème',
        content: 'Si vous rencontrez une difficulté pour accéder à un contenu ou à une fonctionnalité, écrivez-nous : nous nous efforcerons de vous apporter une solution ou une alternative.'
      }
    ],
    actions: [{ label: 'Signaler un problème d’accessibilité', to: '/contact' }]
  },
  {
    path: '/partner-disputes',
    title: 'Réclamation partenaires',
    intro: 'Hôtes et partenaires : si vous êtes en désaccord avec une décision de HomeSweetLoc, voici comment déposer une réclamation.',
    sections: [
      {
        title: 'Motifs de réclamation',
        content: 'Vous pouvez contester notamment :',
        bullets: [
          'La suspension ou le refus de publication d’une annonce.',
          'Un versement manquant, incomplet ou retardé.',
          'Le retrait d’un avis ou d’un contenu.',
          'Un litige avec un voyageur non résolu à l’amiable.'
        ]
      },
      {
        title: 'Déposer une réclamation',
        content: 'Contactez-nous depuis votre espace en indiquant votre identifiant de compte, la référence de la réservation ou de l’annonce concernée, une description du problème et toute pièce justificative.'
      },
      {
        title: 'Traitement',
        content: 'Chaque réclamation reçoit un accusé de réception sous 48h. Elle est examinée par une personne qui n’a pas pris la décision initiale, et une réponse motivée vous est apportée sous 15 jours ouvrés au maximum.'
      }
    ],
    actions: [
      { label: 'Contacter l’assistance', to: '/support' },
      { label: 'Aide aux partenaires', to: '/partner-help' }
    ]
  },
  {
    path: '/modern-slavery',
    title: 'Charte relative à l’esclavage moderne',
    intro: 'HomeSweetLoc condamne toute forme d’esclavage moderne, de travail forcé et de traite des êtres humains.',
    sections: [
      {
        title: 'Notre position',
        content: 'Nous refusons toute collaboration avec des hôtes, partenaires ou fournisseurs qui recourent au travail forcé, au travail des enfants ou à l’exploitation de personnes.'
      },
      {
        title: 'Nos engagements',
        content: 'Pour prévenir ces risques :',
        bullets: [
          'Nos conditions applicables aux hôtes et partenaires interdisent explicitement ces pratiques.',
          'Les annonces et comptes suspects sont examinés puis suspendus le cas échéant.',
          'Notre équipe est sensibilisée aux signaux d’alerte liés à la traite des êtres humains dans l’hébergement.'
        ]
      },
      {
        title: 'Signaler une situation',
        content: 'Si vous pensez qu’une personne est victime d’exploitation dans un logement proposé sur notre site, contactez immédiatement les autorités (police : 117) puis notre assistance. Les signalements sont traités de façon confidentielle.'
      }
    ],
    actions: [{ label: 'Faire un signalement', to: '/contact' }]
  },
  {
    path: '/human-rights',
    title: 'Charte relative aux droits humains',
    intro: 'Le respect des droits humains guide nos relations avec les voyageurs, les hôtes, les partenaires et nos équipes.',
    sections: [
      {
        title: 'Non-discrimination',
        content: 'Aucun voyageur ne peut se voir refuser une réservation en raison de son origine, sa religion, son genre, son handicap, son âge ou toute autre caractéristique protégée. Les hôtes qui ne respectent pas cette règle peuvent être exclus de la plateforme.'
      },
      {
        title: 'Respect de la vie privée',
        content: 'Les données personnelles sont traitées conformément à notre charte de confidentialité. Les caméras de surveillance sont interdites dans les espaces privés (chambres, salles de bain) et doivent être signalées dans l’annonce pour les espaces communs.'
      },
      {
        title: 'Conditions de travail',
        content: 'Nous veillons à des conditions de travail équitables pour nos équipes et attendons de nos partenaires qu’ils respectent le droit du travail applicable.'
      },
      {
        title: 'Communautés locales',
        content: 'Nous encourageons un tourisme respectueux des habitants, de leur culture et de leur environnement.'
      }
    ],
    actions: [{ label: 'Charte de confidentialité', to: '/privacy' }]
  },
  {
    path: '/partner-help',
    title: 'Aide aux partenaires',
    intro: 'Tout ce qu’il faut savoir pour gérer vos annonces, vos réservations et vos versements sur HomeSweetLoc.',
    sections: [
      {
        title: 'Publier une annonce',
        content: 'Depuis votre espace hôte, créez votre annonce avec photos, description, équipements et tarifs. Elle est vérifiée par notre équipe avant d’être visible sur le site.'
      },
      {
        title: 'Gérer le calendrier',
        content: 'Bloquez des dates, définissez des promotions et synchronisez votre calendrier avec d’autres plateformes grâce à l’import/export iCal.'
      },
      {
        title: 'Versements',
        content: 'Le montant de chaque séjour vous est versé après l’arrivée du voyageur, déduction faite de la commission HomeSweetLoc. Retrouvez l’historique dans votre tableau de bord.'
      },
      {
        title: 'Agences et prestataires',
        content: 'Agences de voyage, loueurs de voitures, taxis et organisateurs d’activités peuvent publier leurs offres depuis l’espace partenaire, après validation de leur compte.'
      }
    ],
    actions: [
      { label: 'Espace hôte', to: '/host' },
      { label: 'Espace partenaire', to: '/partner' },
      { label: 'Contacter l’assistance', to: '/support' }
    ]
  },
  {
    path: '/affiliates',
    title: 'Devenir affilié',
    intro: 'Blogueurs, influenceurs, sites de voyage : recommandez HomeSweetLoc à votre audience et soyez rémunéré pour chaque réservation.',
    sections: [
      {
        title: 'Comment ça marche',
        content: 'En trois étapes :',
        bullets: [
          'Vous candidatez au programme en nous présentant votre site ou vos réseaux.',
          'Nous vous fournissons des liens de suivi personnalisés.',
          'Vous touchez une commission sur chaque séjour réservé et réalisé via vos liens.'
        ]
      },
      {
        title: 'Qui peut participer ?',
        content: 'Tout éditeur de contenu (site, blog, chaîne vidéo, compte social) dont l’audience s’intéresse au voyage, au logement ou au Cameroun, et qui respecte nos règles de communication.'
      },
      {
        title: 'Candidater',
        content: 'Envoyez-nous le lien vers votre site ou vos réseaux, une estimation de votre audience et la façon dont vous souhaitez présenter HomeSweetLoc. Nous répondons sous une semaine.'
      }
    ],
    actions: [{ label: 'Envoyer ma candidature', to: '/contact' }]
  },
  {
    path: '/how-we-work',
    title: 'Le fonctionnement de notre site',
    intro: 'Comment HomeSweetLoc classe les résultats, fixe les prix et se rémunère, en toute transparence.',
    sections: [
      {
        title: 'Notre modèle',
        content: 'HomeSweetLoc met en relation des voyageurs avec des hôtes et des prestataires de voyage. Nous ne sommes pas propriétaires des logements proposés. Nous percevons une commission sur chaque réservation réalisée.'
      },
      {
        title: 'Classement des résultats',
        content: 'L’ordre d’affichage par défaut tient compte de la pertinence par rapport à votre recherche, des avis et notes, de la disponibilité et du prix. Vous pouvez à tout moment trier les résultats par prix ou par note.'
      },
      {
        title: 'Prix affichés',
        content: 'Le prix affiché inclut le tarif fixé par l’hôte. Les frais éventuels (ménage, frais de service, taxe de séjour) sont détaillés avant la confirmation de la réservation.'
      },
      {
        title: 'Avis',
        content: 'Seuls les voyageurs ayant effectué un séjour via HomeSweetLoc peuvent laisser un avis. Les avis ne sont ni achetés ni modifiés ; ils peuvent être retirés uniquement s’ils enfreignent nos règles relatives aux contenus.'
      }
    ],
    actions: [
      { label: 'Conditions de service', to: '/terms' },
      { label: 'Règles relatives aux contenus', to: '/content-guidelines' }
    ]
  },
  {
    path: '/sustainability',
    title: 'Durabilité',
    intro: 'Voyager mieux, en réduisant son impact et en soutenant les économies locales.',
    sections: [
      {
        title: 'Nos engagements',
        content: 'Nous encourageons des pratiques responsables chez nos hôtes et partenaires :',
        bullets: [
          'Économies d’eau et d’énergie (éclairage LED, équipements économes).',
          'Réduction du plastique à usage unique.',
          'Tri des déchets lorsque la collecte le permet.',
          'Mise en avant des artisans, guides et commerces locaux.'
        ]
      },
      {
        title: 'Conseils aux voyageurs',
        content: 'Privilégiez les longs séjours aux allers-retours fréquents, les transports partagés, et respectez les espaces naturels et les communautés que vous visitez.'
      },
      {
        title: 'Économie locale',
        content: 'La majorité de chaque réservation revient directement aux hôtes, souvent des particuliers et petites entreprises locales.'
      }
    ],
    actions: [{ label: 'Devenir hôte', to: '/become-host' }]
  },
  {
    path: '/press',
    title: 'Centre de presse',
    intro: 'Informations et contacts pour les journalistes et les médias.',
    sections: [
      {
        title: 'À propos de HomeSweetLoc',
        content: 'HomeSweetLoc est une plateforme de location d’hébergements et de services de voyage (vols, voitures, taxis, activités), basée à Douala, au Cameroun.'
      },
      {
        title: 'Demandes presse',
        content: 'Pour toute demande d’interview, d’information ou de visuels, contactez notre service communication en précisant votre média et vos délais.'
      },
      {
        title: 'Ressources',
        content: 'Logo, visuels et présentation de l’entreprise sont disponibles sur demande.'
      }
    ],
    actions: [
      { label: 'Contacter le service presse', to: '/contact' },
      { label: 'À propos', to: '/about' }
    ]
  },
  {
    path: '/careers',
    title: 'Recrutement',
    intro: 'Rejoignez une équipe qui facilite le voyage et le logement au Cameroun et au-delà.',
    sections: [
      {
        title: 'Pourquoi nous rejoindre',
        content: 'Une équipe à taille humaine, des projets concrets, et l’occasion d’avoir un impact direct sur l’expérience de milliers de voyageurs et d’hôtes.'
      },
      {
        title: 'Métiers',
        content: 'Nous recrutons régulièrement dans les domaines suivants :',
        bullets: [
          'Service client et assistance voyageurs.',
          'Relation hôtes et développement des partenariats.',
          'Développement web et mobile.',
          'Marketing et communication.'
        ]
      },
      {
        title: 'Candidature spontanée',
        content: 'Aucune offre ne correspond à votre profil ? Envoyez-nous votre CV et quelques lignes sur vos motivations via le formulaire de contact.'
      }
    ],
    actions: [{ label: 'Envoyer ma candidature', to: '/contact' }]
  },
  {
    path: '/investors',
    title: 'Relations avec les investisseurs',
    intro: 'Informations à destination des investisseurs et partenaires financiers.',
    sections: [
      {
        title: 'Notre ambition',
        content: 'Devenir la référence de la réservation d’hébergements et de services de voyage en Afrique centrale, en combinant offre locale, paiement Mobile Money et accompagnement de proximité.'
      },
      {
        title: 'Informations financières',
        content: 'Les informations financières et la présentation de l’entreprise sont communiquées sur demande aux investisseurs qualifiés.'
      },
      {
        title: 'Contact',
        content: 'Pour toute demande, contactez la direction en précisant l’objet de votre démarche.'
      }
    ],
    actions: [{ label: 'Contacter la direction', to: '/contact' }]
  },
  {
    path: '/content-guidelines',
    title: 'Règles relatives aux contenus et signalement',
    intro: 'Les règles qui s’appliquent aux annonces, photos, avis et messages publiés sur HomeSweetLoc, et comment signaler un contenu.',
    sections: [
      {
        title: 'Contenus interdits',
        content: 'Sont notamment interdits :',
        bullets: [
          'Les propos haineux, discriminatoires, menaçants ou harcelants.',
          'Les informations fausses ou trompeuses (photos non représentatives, équipements inexistants).',
          'Les coordonnées personnelles visant à contourner la plateforme.',
          'Les contenus à caractère sexuel ou violent, ou portant atteinte à la vie privée d’autrui.',
          'La promotion d’activités illégales.'
        ]
      },
      {
        title: 'Avis',
        content: 'Un avis doit porter sur un séjour réellement effectué, rester respectueux et pertinent. Les avis rédigés en échange d’une contrepartie sont interdits.'
      },
      {
        title: 'Signaler un contenu',
        content: 'Pour signaler une annonce, un avis ou un message, contactez l’assistance en indiquant le lien ou la référence du contenu et le motif du signalement. Chaque signalement est examiné et une décision est prise sous 72h.'
      },
      {
        title: 'Sanctions',
        content: 'Selon la gravité, un contenu peut être retiré, et le compte concerné averti, suspendu ou fermé définitivement.'
      }
    ],
    actions: [
      { label: 'Signaler un contenu', to: '/support' },
      { label: 'Conditions de service', to: '/terms' }
    ]
  }
]
