import { ClientSpacePage } from '@/components/ClientSpacePage';
import { OMRA_PACKAGES, type OmraPackage, type QuoteRequestType } from '@/data/salamData';
import { getCurrentClient } from '@/lib/clientAuth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import type { FullDossierDTO, NotificationDTO } from '@/lib/pilgrimage';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function MonEspaceRoute({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; pkg?: string }>;
}) {
  const params = await searchParams;
  const client = await getCurrentClient();

  let dossiers: FullDossierDTO[] = [];
  let notifications: NotificationDTO[] = [];
  let packages: OmraPackage[] = OMRA_PACKAGES;

  try {
    const [rawDossiers, rawNotifications, rawPackages] = await Promise.all([
      client
        ? prisma.dossier.findMany({
            where: {
              OR: [{ clientId: client.id }, { email: client.email }],
            },
            include: FULL_DOSSIER_INCLUDE,
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
      client
        ? prisma.notification.findMany({
            where: { recipientType: 'CLIENT', recipientEmail: client.email },
            orderBy: { createdAt: 'desc' },
            take: 30,
          })
        : Promise.resolve([]),
      prisma.omraPackage.findMany({ orderBy: { createdAt: 'desc' } }),
    ]);

    dossiers = rawDossiers.map(formatFullDossier);
    notifications = rawNotifications.map((n) => ({
      id: n.id,
      dossierId: n.dossierId,
      recipientType: n.recipientType,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    }));

    if (rawPackages.length > 0) {
      packages = rawPackages.map((p) => ({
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
  } catch (error) {
    console.error('Error loading /mon-espace:', error);
  }

  return (
    <ClientSpacePage
      initialClient={client}
      initialDossiers={dossiers}
      initialNotifications={notifications}
      packages={packages}
      initialAuthMode={params.mode === 'register' ? 'register' : 'login'}
      nextAction={params.next ?? null}
      nextPackageId={params.pkg ?? null}
    />
  );
}
