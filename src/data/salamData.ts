export type SearchTabId = 'vols' | 'visa' | 'omra' | 'hotel';

export type QuoteRequestType =
  | "Billet d'avion international"
  | 'Forfait Oumrah'
  | 'Pré-inscription Hadj 2027'
  | 'Assistance Visa & formalités'
  | 'Hôtel & transport / Groupe';

export interface OmraPackage {
  id: string;
  badge: string;
  badgeVariant: 'primary' | 'secondary';
  title: string;
  duration: string;
  subtitle: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  features: string[];
  quoteType: QuoteRequestType;
  prefillDestination: string;
  itinerary: {
    day: string;
    title: string;
    detail: string;
  }[];
  includedItems: string[];
}

export interface DestinationCard {
  id: string;
  city: string;
  routeCode: string;
  description: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  prefillDestination: string;
}

export interface ProcessStep {
  code: string;
  title: string;
  description: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  context: string;
  date: string;
}

export interface GuideArticle {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  readTime: string;
  sections: {
    heading: string;
    points: string[];
  }[];
}

export interface ClientDossier {
  reference: string;
  fullName: string;
  email: string;
  requestType: QuoteRequestType;
  destinationAndDates: string;
  createdAt: string;
  status: 'Dossier enregistré' | 'Vérification conseiller' | 'Proposition envoyée';
  checklist: {
    id: string;
    label: string;
    completed: boolean;
  }[];
}

export const HERO_IMAGE = {
  url: 'https://lh3.googleusercontent.com/aida/ALJJyrCXbKGG_5Qnnmp1Glew8eIehELtGafj8s9hlRpgmYVz8L_OlBTUecqDrT5OYMeXV5kDstzMoXtlCal_UtHKVrvuFvRayWYrzyS1rgqpv3-Zo2BpRg-FYwQ0fVjhV3xLN7eEfUqFQb4ej0DilArLqfgwognuPlaM98zvkqmaNJoBHOlkc8n8_DfcDPdOG9A2U_-IStr1492m_05mIpckE4S21rZq_7VVJV-ZvS_D0YTrPBI32c90cvXAV7E1jS25',
  alt: "Aile d'avion au-dessus des nuages au lever du soleil",
};

export const OMRA_PACKAGES: OmraPackage[] = [
  {
    id: 'omra-confort',
    badge: 'Départ Février 2027',
    badgeVariant: 'primary',
    title: 'Omra Confort — 14 Jours',
    duration: '14J / 13N',
    subtitle: 'Hôtels 5★ face au Haram à La Mecque et à Médine',
    priceLabel: '1 450 000 FCFA',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAMvX7WVkSUoucep768pWblPs-R76CTqMJmEjfBQEpHOPnL8v-bbdQGGEkH0oFO9f71hvj2qmAE60VxGl7Y6ZARgHyYcMioVLQxCp3LSrUeYrKzpfHuOqXMYVO_yOi0MGf85fGtsRZzctLQ4BxRjdzIUgDWlQwIaG_kZSU7KsfbFPULQbp6M3tIdPKs42Um_Bm0bI-CzFXZggcOKFZOi3UgmfuwCnUCvCXwX_jUVtEMXu4Zrjvr',
    imageAlt: 'Esplanade de Masjid al-Haram à La Mecque',
    features: [
      "Billet d'avion aller-retour et visa Omra inclus",
      'Transferts climatisés et visites guidées (Ziyarat)',
      'Encadrement spirituel et logistique permanent',
    ],
    quoteType: 'Forfait Oumrah',
    prefillDestination: 'Omra Confort 14 Jours — Départ Février 2027',
    itinerary: [
      {
        day: 'Jours 1 à 5 · Médine',
        title: 'Accueil à Djeddah / Médine et recueillement à Al-Masjid an-Nabawi',
        detail:
          'Installation en hôtel 5★ à moins de 150 m de la mosquée du Prophète, visites des sites historiques (Quba, Ouhoud) et rappels spirituels.',
      },
      {
        day: 'Jours 6 à 13 · La Mecque',
        title: 'Accomplissement de la Oumrah et séjour face au Haram',
        detail:
          "Départ en bus climatisé VIP vers La Mecque après Miqat, accompagnement pas à pas pour le Tawaf et le Sa'y, puis Ziyarat (Jabal al-Nour, Arafat, Mina).",
      },
      {
        day: 'Jour 14 · Retour',
        title: 'Transfert vers Djeddah et vol retour vers Bamako',
        detail:
          'Assistance bagages et eau de Zamzam homologuée à l’aéroport international Roi-Abdelaziz.',
      },
    ],
    includedItems: [
      'Vol aller-retour Bamako – Djeddah / Médine',
      'Visa Oumrah et assurance médicale saoudienne',
      'Hébergement 5★ avec petit-déjeuner buffet',
      'Encadrement francophone et bambara dédié',
    ],
  },
  {
    id: 'omra-decouverte',
    badge: 'Spécial Ramadan',
    badgeVariant: 'secondary',
    title: 'Omra Découverte & Famille',
    duration: '10J / 09N',
    subtitle: 'Hôtels 4★ sélectionnés à 300 m des mosquées',
    priceLabel: '1 150 000 FCFA',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrC7imkmmqc94_qvIpEG8njK8SBtqBXBwEBni_S1WfBeW9k4BSCfP9uQXeKGxo7Pa8l7uTkc9P7ibWkd35UEiCmPCcUjXgNLB63c7cbfMfxJdwLOrtDBd0FV-3XuepF_av7ORJ7duZs6vtT3opww-I3Nad5qg5wdgnJtHcjad8R7LRHktQizrIQjQVBFd2geiT2KVF3kNO4DXQkV6D5zXZv-Tz026oQMAD9wfbPWOeRpUEGcMzmGwd2g',
    imageAlt: 'Esplanade et ombrelles de la mosquée du Prophète à Médine',
    features: [
      'Tarifs préférentiels pour familles et groupes',
      'Petit-déjeuner buffet et accueil VIP à Djeddah',
      'Préparation pratique avant le départ en agence',
    ],
    quoteType: 'Forfait Oumrah',
    prefillDestination: 'Omra Découverte & Famille — Spécial Ramadan (10 Jours)',
    itinerary: [
      {
        day: 'Jours 1 à 4 · Médine',
        title: 'Séjour familial à proximité immédiate du Haram',
        detail:
          'Chambres familiales communicantes ou quadruples, accueil personnalisé à l’aéroport et visites guidées adaptées aux aînés et enfants.',
      },
      {
        day: 'Jours 5 à 9 · La Mecque',
        title: 'Oumrah accompagnée et prières à Masjid al-Haram',
        detail:
          'Transferts directs en autocar moderne, repas du suhoor / petit-déjeuner selon le calendrier Ramadan et assistance médicale sur place.',
      },
      {
        day: 'Jour 10 · Retour',
        title: 'Formalités de départ et retour sur Bamako',
        detail: 'Accompagnement de groupe jusqu’à l’embarquement.',
      },
    ],
    includedItems: [
      'Billet aller-retour avec bagages 2x23 kg',
      'Visa Oumrah et frais administratifs',
      'Hôtels 4★ à 300 m des esplanades',
      'Séance de préparation pratique à Bamako',
    ],
  },
];

export const DESTINATION_CARDS: DestinationCard[] = [
  {
    id: 'istanbul',
    city: 'Istanbul',
    routeCode: 'BKO → IST',
    description: 'Vols directs et escales rapides · 2 bagages soute inclus',
    priceLabel: 'Dès 485 000 FCFA',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCY4OApORs5JtqPTM61scVB7FrmM7KTfDdUWVAZsYj1p1xEf1oURlbyVrQYhncQqpYT1rvPeO6fOorqAfNZy0QbRo1RpGTdjL5zKcZnSRdiFmhlRs67Q-mO_RhaaK9oSHRtCnhDUJJNsKJXnLngXPUlObrCxDMEbt8bmmV_KYgk3JpvA3iN8w_ElIMFccWMvK1qby2VHhga_td9_NK0PvPPNq7581mtQNHXZgyXNYlR_oAfxITrVLgs',
    imageAlt: 'Vue panoramique du Bosphore à Istanbul',
    prefillDestination: 'Bamako (BKO) → Istanbul (IST) — Aller-retour',
  },
  {
    id: 'paris',
    city: 'Paris',
    routeCode: 'BKO → CDG',
    description: 'Liaisons quotidiennes · Tarifs étudiants, affaires et familles',
    priceLabel: 'Dès 520 000 FCFA',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrA57h2lyh4nb-X_2c48ZR3XDFwXdr46jr9dOIwk12gF9E9s0RXhWvzo2IZUhea07Dv3_96IROVE-H_-WC87HdpREifRE68aFVrEe4aIDs5INGQoHzU5H6TXHgDO80EQIGfJqHu2fnZtbHEdIen9usZX2oNE0q2i3XQWsBPVvLxi0jRl2jA5LF4XR3lV087HTEz3v49RxDSyveMEC5-moxAp1kJdkt1nW26lkL1Cww6cuhgWWw',
    imageAlt: 'Boulevards parisiens et Tour Eiffel sous le soleil',
    prefillDestination: 'Bamako (BKO) → Paris (CDG) — Aller-retour',
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    code: 'ÉTAPE 1',
    title: 'Vous envoyez votre demande',
    description:
      'Depuis le site ou votre espace client, un dossier unique est créé instantanément.',
  },
  {
    code: 'ÉTAPE 2',
    title: 'Un conseiller vous propose',
    description:
      'Nous comparons les vols, vérifions les pièces visa et vous confirmons les tarifs.',
  },
  {
    code: 'ÉTAPE 3',
    title: 'Validation & règlement',
    description:
      'Vous validez votre itinéraire et réglez en agence avec échéancier clair.',
  },
  {
    code: 'ÉTAPE 4',
    title: "Voyagez l'esprit serein",
    description:
      'Recevez vos billets et documents dans votre espace client avec assistance continue.',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'oumar',
    quote:
      "« J'ai inscrit mes parents pour la Oumrah depuis la France. Le suivi des passeports et l'hôtel près du Haram étaient exactement comme annoncé. »",
    author: 'Oumar K.',
    context: 'Bamako · Oumrah Confort',
    date: 'Fév 2026',
  },
  {
    id: 'mariam',
    quote:
      '« Réponse rapide sur WhatsApp pour un billet Bamako–Dubaï en urgence, avec modification de retour gérée sans stress. »',
    author: 'Mariam S.',
    context: 'Bamako · Billetterie affaires',
    date: 'Avr 2026',
  },
  {
    id: 'ibrahim',
    quote:
      "« L'accompagnement pour la liste des pièces de visa Schengen m'a évité plusieurs allers-retours. Équipe sérieuse et disponible. »",
    author: 'Ibrahim D.',
    context: 'Kayes · Assistance Visa',
    date: 'Sept 2026',
  },
];

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'guide-schengen',
    category: 'Visas',
    title: 'Documents pour un visa Schengen depuis Bamako',
    excerpt:
      'Justificatifs de ressources, assurance voyage et prise de rendez-vous : la liste vérifiée.',
    readTime: 'Lire le guide · 4 min',
    sections: [
      {
        heading: 'Pièces d’identité et dossier de base',
        points: [
          'Passeport valide au moins 3 mois après la date prévue de retour, avec au moins 2 pages vierges.',
          'Formulaire de demande dûment complété et 2 photographies d’identité récentes aux normes biométriques.',
          'Réservation de vol aller-retour vérifiable (fournie par Salam SARL sans risque d’achat définitif prématuré).',
        ],
      },
      {
        heading: 'Justificatifs financiers, hébergement et assurance',
        points: [
          'Attestation d’assurance voyage couvrant un minimum de 30 000 € de frais médicaux et de rapatriement.',
          'Attestation d’accueil ou réservation d’hôtel confirmée couvrant toute la durée du séjour.',
          'Trois derniers relevés bancaires, attestation de travail ou registre de commerce selon votre statut.',
        ],
      },
    ],
  },
  {
    id: 'guide-omra',
    category: 'Hadj & Oumrah',
    title: 'Préparer sa Oumrah : la liste complète',
    excerpt:
      "Vaccins obligatoires, validité du passeport, ihram et conseils pratiques avant l'embarquement.",
    readTime: 'Lire le guide · 5 min',
    sections: [
      {
        heading: 'Formalités sanitaires et passeport',
        points: [
          'Passeport biométrique valide au moins 6 mois après la date de retour prévue.',
          'Carnet de vaccination international à jour (méningocoque ACYW135 et fièvre jaune).',
          'Photos d’identité sur fond blanc et fiche de renseignements remplie avec votre conseiller Salam SARL.',
        ],
      },
      {
        heading: 'Effets personnels indispensables',
        points: [
          'Deux tenues d’Ihram propres (pour les hommes) et vêtements amples et légers pour Médine et La Mecque.',
          'Sandales confortables sans couture couvrant le talon (pour les hommes en Ihram) et trousse de soins basique.',
          'Sacoche bandoulière sécurisée pour conserver votre badge pèlerin et vos effets personnels lors du Tawaf.',
        ],
      },
    ],
  },
  {
    id: 'guide-bagages',
    category: 'Billetterie',
    title: "Franchise bagages : ce qu'il faut savoir",
    excerpt:
      'Poids autorisés en soute et en cabine selon les compagnies desservant Bamako.',
    readTime: 'Lire le guide · 3 min',
    sections: [
      {
        heading: 'Standards des compagnies au départ de Bamako (BKO)',
        points: [
          'Turkish Airlines & Royal Air Maroc : généralement 2 pièces de 23 kg en soute sur la majorité des tarifs économiques internationaux.',
          'Air France & Ethiopian Airlines : 1 à 2 pièces de 23 kg selon la classe tarifaire (Light, Standard ou Flex) — vérifiez toujours votre billet.',
          'Bagage cabine : 7 à 12 kg selon la compagnie, dimensions maximales standard 55 x 35 x 25 cm.',
        ],
      },
      {
        heading: 'Conseils Salam SARL pour éviter les excédents',
        points: [
          'Pesez vos valises avant de vous rendre à l’aéroport Modibo Keïta.',
          'Demandez à votre conseiller l’ajout d’un bagage supplémentaire à l’avance : le tarif en agence est souvent 30 à 40 % inférieur au tarif comptoir.',
        ],
      },
    ],
  },
];

export const INITIAL_DOSSIERS: ClientDossier[] = [
  {
    reference: 'SAL-2026-0041',
    fullName: 'Aïssata Traoré',
    email: 'aissatatraore854@gmail.com',
    requestType: 'Forfait Oumrah',
    destinationAndDates: 'Omra Confort 14 Jours — Février 2027',
    createdAt: '10 déc. 2026',
    status: 'Vérification conseiller',
    checklist: [
      { id: 'pass', label: 'Passeport valide (6 mois minimum)', completed: true },
      { id: 'vax', label: 'Carnet de vaccination (Méningite & Fièvre jaune)', completed: false },
      { id: 'photo', label: "2 photos d'identité sur fond blanc", completed: true },
    ],
  },
];
