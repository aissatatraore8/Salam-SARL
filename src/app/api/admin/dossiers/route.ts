import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';

export async function GET() {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const dossiers = await prisma.dossier.findMany({
    include: FULL_DOSSIER_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ dossiers: dossiers.map(formatFullDossier) });
}
