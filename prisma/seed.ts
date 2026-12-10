import { PrismaClient } from '@prisma/client';
import {
  DESTINATION_CARDS,
  GUIDE_ARTICLES,
  INITIAL_DOSSIERS,
  OMRA_PACKAGES,
  TESTIMONIALS,
} from '../src/data/salamData';

const prisma = new PrismaClient();

async function main() {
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

  console.log('Seed Salam SARL MySQL terminé avec succès.');
}

main()
  .catch((e) => {
    console.error('Erreur lors du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
