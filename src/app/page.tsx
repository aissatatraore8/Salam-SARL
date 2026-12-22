import { SalamApp } from '@/components/SalamApp';
import {
  DESTINATION_CARDS,
  GUIDE_ARTICLES,
  OMRA_PACKAGES,
  TESTIMONIALS,
  type DestinationCard,
  type GuideArticle,
  type OmraPackage,
  type QuoteRequestType,
  type Testimonial,
} from '@/data/salamData';
import { getCurrentClient } from '@/lib/clientAuth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import type { FullDossierDTO } from '@/lib/pilgrimage';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const currentClient = await getCurrentClient();

  let initialDossiers: FullDossierDTO[] = [];
  let initialPackages: OmraPackage[] = OMRA_PACKAGES;
  let initialDestinations: DestinationCard[] = DESTINATION_CARDS;
  let initialTestimonials: Testimonial[] = TESTIMONIALS;
  let initialGuides: GuideArticle[] = GUIDE_ARTICLES;
  let siteSettings: Record<string, string> = {};

  try {
    const [dossiers, packages, destinations, testimonials, guides, settings] = await Promise.all([
      currentClient
        ? prisma.dossier.findMany({
            where: {
              OR: [{ clientId: currentClient.id }, { email: currentClient.email }],
            },
            include: FULL_DOSSIER_INCLUDE,
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
      prisma.omraPackage.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.destination.findMany(),
      prisma.testimonial.findMany(),
      prisma.guideArticle.findMany(),
      prisma.siteSetting.findMany(),
    ]);

    initialDossiers = dossiers.map(formatFullDossier);

    if (packages.length > 0) {
      initialPackages = packages.map((p) => ({
        id: p.id,
        badge: p.badge,
        badgeVariant: p.badgeVariant === 'secondary' ? 'secondary' : 'primary',
        title: p.title,
        duration: p.duration,
        subtitle: p.subtitle,
        priceLabel: p.priceLabel,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        features: Array.isArray(p.features) ? (p.features as string[]) : [],
        quoteType: p.quoteType as QuoteRequestType,
        prefillDestination: p.prefillDestination,
        itinerary: Array.isArray(p.itinerary)
          ? (p.itinerary as OmraPackage['itinerary'])
          : [],
        includedItems: Array.isArray(p.includedItems)
          ? (p.includedItems as string[])
          : [],
      }));
    }

    if (destinations.length > 0) {
      initialDestinations = destinations.map((d) => ({
        id: d.id,
        city: d.city,
        routeCode: d.routeCode,
        description: d.description,
        priceLabel: d.priceLabel,
        imageUrl: d.imageUrl,
        imageAlt: d.imageAlt,
        prefillDestination: d.prefillDestination,
      }));
    }

    if (testimonials.length > 0) {
      initialTestimonials = testimonials.map((t) => ({
        id: t.id,
        quote: t.quote,
        author: t.author,
        context: t.context,
        date: t.dateLabel,
      }));
    }

    if (guides.length > 0) {
      initialGuides = guides.map((g) => ({
        id: g.id,
        category: g.category,
        title: g.title,
        excerpt: g.excerpt,
        readTime: g.readTime,
        sections: Array.isArray(g.sections) ? (g.sections as GuideArticle['sections']) : [],
      }));
    }

    siteSettings = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  } catch (error) {
    console.error('Fallback to static data (MySQL unreachable):', error);
  }

  return (
    <SalamApp
      initialClient={currentClient}
      initialDossiers={initialDossiers}
      initialPackages={initialPackages}
      initialDestinations={initialDestinations}
      initialTestimonials={initialTestimonials}
      initialGuides={initialGuides}
      siteSettings={siteSettings}
    />
  );
}
