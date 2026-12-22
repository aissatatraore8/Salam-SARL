import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const pilgrimId = Number(id);
  if (!Number.isInteger(pilgrimId)) {
    return NextResponse.json({ error: 'ID pèlerin invalide.' }, { status: 400 });
  }

  const existing = await prisma.pilgrim.findUnique({
    where: { id: pilgrimId },
    include: { dossier: true },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Pèlerin introuvable.' }, { status: 404 });
  }

  const body = (await request.json()) as {
    status?: string;
    adminComment?: string | null;
  };

  const updatedPilgrim = await prisma.pilgrim.update({
    where: { id: pilgrimId },
    data: {
      ...(typeof body.status === 'string' && body.status.trim()
        ? { status: body.status.trim() }
        : {}),
      ...(body.adminComment !== undefined
        ? { adminComment: body.adminComment ? body.adminComment.trim() : null }
        : {}),
    },
  });

  // Notify client about this specific pilgrim dossier
  await prisma.notification.create({
    data: {
      dossierId: existing.dossierId,
      recipientType: 'CLIENT',
      recipientEmail: existing.dossier.email.toLowerCase(),
      title: `Dossier pèlerin ${existing.firstName} ${existing.lastName} (${existing.reference})`,
      message: [
        `Statut du pèlerin : ${updatedPilgrim.status}.`,
        updatedPilgrim.adminComment ? `Note agence : ${updatedPilgrim.adminComment}` : '',
      ]
        .filter(Boolean)
        .join(' '),
    },
  });

  const fullDossier = await prisma.dossier.findUniqueOrThrow({
    where: { id: existing.dossierId },
    include: FULL_DOSSIER_INCLUDE,
  });

  return NextResponse.json({ dossier: formatFullDossier(fullDossier) });
}
