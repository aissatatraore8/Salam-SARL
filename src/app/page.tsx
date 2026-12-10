import { SalamApp } from '@/components/SalamApp';
import { INITIAL_DOSSIERS } from '@/data/salamData';
import { formatDossier } from '@/lib/dossiers';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let initialDossiers = INITIAL_DOSSIERS;

  try {
    const records = await prisma.dossier.findMany({
      include: { checklist: { orderBy: { id: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    initialDossiers = records.map(formatDossier);
  } catch (error) {
    console.error('Fallback to INITIAL_DOSSIERS (MySQL unreachable):', error);
  }

  return <SalamApp initialDossiers={initialDossiers} />;
}
