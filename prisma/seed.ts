import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import {
  DESTINATION_CARDS,
  GUIDE_ARTICLES,
  INITIAL_DOSSIERS,
  OMRA_PACKAGES,
  TESTIMONIALS,
} from '../src/data/salamData';
import { ALL_PERMISSION_KEYS } from '../src/lib/permissions';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

const DEFAULT_SETTINGS = [
  {
    key: 'show_pilgrimage_section',
    value: 'true',
    label: 'Afficher la section Hadj & Oumrah',
    category: 'features',
  },
  {
    key: 'show_destinations_section',
    value: 'true',
    label: 'Afficher les destinations phares',
    category: 'features',
  },
  {
    key: 'show_testimonials_section',
    value: 'true',
    label: 'Afficher les témoignages clients',
    category: 'features',
  },
  {
    key: 'show_guides_section',
    value: 'true',
    label: 'Afficher les guides pratiques',
    category: 'features',
  },
  {
    key: 'enable_quote_form',
    value: 'true',
    label: 'Activer le formulaire de devis en ligne',
    category: 'features',
  },
  {
    key: 'agency_phone',
    value: '+223 76 00 00 00',
    label: "Téléphone de l'agence",
    category: 'contact',
  },
  {
    key: 'agency_whatsapp',
    value: '+223 76 00 00 00',
    label: 'Numéro WhatsApp',
    category: 'contact',
  },
  {
    key: 'agency_email',
    value: 'contact@salamsarl.ml',
    label: 'Adresse e-mail officielle',
    category: 'contact',
  },
  {
    key: 'announcement_banner',
    value: 'Pré-inscriptions Hadj 2027 & Omra Février 2027 ouvertes à Bamako',
    label: "Bandeau d'annonce principal",
    category: 'general',
  },
  // Paramètres modifiables de la page Hadj
  {
    key: 'hadj_season',
    value: 'Hadj 2027',
    label: 'Hadj — Saison concernée',
    category: 'hadj',
  },
  {
    key: 'hadj_destination',
    value: 'La Mecque et Médine',
    label: 'Hadj — Destination',
    category: 'hadj',
  },
  {
    key: 'hadj_period',
    value: 'Dates à confirmer (Dhu al-Hijjah 1448)',
    label: 'Hadj — Période',
    category: 'hadj',
  },
  {
    key: 'hadj_duration',
    value: 'Selon le programme officiel (env. 21 à 25 jours)',
    label: 'Hadj — Durée du séjour',
    category: 'hadj',
  },
  {
    key: 'hadj_departure',
    value: 'Bamako (Aéroport Modibo Keïta)',
    label: 'Hadj — Ville de départ',
    category: 'hadj',
  },
  {
    key: 'hadj_price',
    value: '3 600 000 FCFA',
    label: 'Hadj — Prix indicatif par pèlerin',
    category: 'hadj',
  },
  {
    key: 'hadj_deposit',
    value: '1 000 000 FCFA à l’inscription',
    label: "Hadj — Montant de l'acompte",
    category: 'hadj',
  },
  {
    key: 'hadj_payment_deadline',
    value: 'Solde complet au plus tard 45 jours avant le départ',
    label: 'Hadj — Date limite de paiement',
    category: 'hadj',
  },
];

async function main() {
  // Default Super Admin user: login "admin" / password "admin123"
  await prisma.user.upsert({
    where: { login: 'admin' },
    update: {},
    create: {
      login: 'admin',
      passwordHash: hashPassword('admin123'),
      fullName: 'Administrateur Salam SARL',
      email: 'admin@salamsarl.ml',
      role: 'SUPER_ADMIN',
      permissions: ALL_PERMISSION_KEYS,
      isActive: true,
    },
  });

  for (const setting of DEFAULT_SETTINGS) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  for (const pkg of OMRA_PACKAGES) {
    await prisma.omraPackage.upsert({
      where: { id: pkg.id },
      update: {
        badge: pkg.badge,
        badgeVariant: pkg.badgeVariant,
        title: pkg.title,
        duration: pkg.duration,
        subtitle: pkg.subtitle,
        priceLabel: pkg.priceLabel,
        imageUrl: pkg.imageUrl,
        imageAlt: pkg.imageAlt,
        features: pkg.features,
        quoteType: pkg.quoteType,
        prefillDestination: pkg.prefillDestination,
        itinerary: pkg.itinerary,
        includedItems: pkg.includedItems,
      },
      create: {
        id: pkg.id,
        badge: pkg.badge,
        badgeVariant: pkg.badgeVariant,
        title: pkg.title,
        duration: pkg.duration,
        subtitle: pkg.subtitle,
        priceLabel: pkg.priceLabel,
        imageUrl: pkg.imageUrl,
        imageAlt: pkg.imageAlt,
        features: pkg.features,
        quoteType: pkg.quoteType,
        prefillDestination: pkg.prefillDestination,
        itinerary: pkg.itinerary,
        includedItems: pkg.includedItems,
      },
    });
  }

  for (const dest of DESTINATION_CARDS) {
    await prisma.destination.upsert({
      where: { id: dest.id },
      update: {
        city: dest.city,
        routeCode: dest.routeCode,
        description: dest.description,
        priceLabel: dest.priceLabel,
        imageUrl: dest.imageUrl,
        imageAlt: dest.imageAlt,
        prefillDestination: dest.prefillDestination,
      },
      create: {
        id: dest.id,
        city: dest.city,
        routeCode: dest.routeCode,
        description: dest.description,
        priceLabel: dest.priceLabel,
        imageUrl: dest.imageUrl,
        imageAlt: dest.imageAlt,
        prefillDestination: dest.prefillDestination,
      },
    });
  }

  for (const item of TESTIMONIALS) {
    await prisma.testimonial.upsert({
      where: { id: item.id },
      update: {
        quote: item.quote,
        author: item.author,
        context: item.context,
        dateLabel: item.date,
      },
      create: {
        id: item.id,
        quote: item.quote,
        author: item.author,
        context: item.context,
        dateLabel: item.date,
      },
    });
  }

  for (const guide of GUIDE_ARTICLES) {
    await prisma.guideArticle.upsert({
      where: { id: guide.id },
      update: {
        category: guide.category,
        title: guide.title,
        excerpt: guide.excerpt,
        readTime: guide.readTime,
        sections: guide.sections,
      },
      create: {
        id: guide.id,
        category: guide.category,
        title: guide.title,
        excerpt: guide.excerpt,
        readTime: guide.readTime,
        sections: guide.sections,
      },
    });
  }

  for (const dossier of INITIAL_DOSSIERS) {
    await prisma.dossier.upsert({
      where: { reference: dossier.reference },
      update: {},
      create: {
        reference: dossier.reference,
        fullName: dossier.fullName,
        email: dossier.email,
        requestType: dossier.requestType,
        destinationAndDates: dossier.destinationAndDates,
        status: dossier.status,
        checklist: {
          create: dossier.checklist.map((c) => ({
            code: c.id,
            label: c.label,
            completed: c.completed,
          })),
        },
      },
    });
  }

  console.log('Seed Salam SARL MySQL terminé (admin / admin123 + contenus + paramètres).');
}

main()
  .catch((e) => {
    console.error('Erreur lors du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
