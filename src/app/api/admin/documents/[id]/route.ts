import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import { DOCUMENT_STATUS_LABELS } from '@/lib/pilgrimage';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const docId = Number(id);
  if (!Number.isInteger(docId)) {
    return NextResponse.json({ error: 'ID document invalide.' }, { status: 400 });
  }

  const existing = await prisma.pilgrimDocument.findUnique({
    where: { id: docId },
    include: { pilgrim: { include: { dossier: true } } },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Document introuvable.' }, { status: 404 });
  }

  const body = (await request.json()) as {
    status?: string;
    reviewNote?: string | null;
  };

  const nextStatus = body.status?.trim() || existing.status;
  const nextNote =
    body.reviewNote !== undefined
      ? body.reviewNote
        ? body.reviewNote.trim()
        : null
      : existing.reviewNote;

  await prisma.pilgrimDocument.update({
    where: { id: docId },
    data: { status: nextStatus, reviewNote: nextNote },
  });

  // If document needs correction, flag pilgrim & dossier for completion
  if (nextStatus === 'A_CORRIGER' || nextStatus === 'REFUSE') {
    await prisma.pilgrim.update({
      where: { id: existing.pilgrimId },
      data: { status: 'Informations ou documents à compléter' },
    });
    if (
      existing.pilgrim.dossier.status === 'Soumise' ||
      existing.pilgrim.dossier.status === 'En cours de vérification'
    ) {
      await prisma.dossier.update({
        where: { id: existing.pilgrim.dossierId },
        data: { status: 'Informations ou documents à compléter' },
      });
    }
  }

  // Notify client
  await prisma.notification.create({
    data: {
      dossierId: existing.pilgrim.dossierId,
      recipientType: 'CLIENT',
      recipientEmail: existing.pilgrim.dossier.email.toLowerCase(),
      title: `Vérification document — ${existing.pilgrim.firstName} ${existing.pilgrim.lastName}`,
      message: [
        `Le document « ${existing.label} » est passé au statut : ${DOCUMENT_STATUS_LABELS[nextStatus] ?? nextStatus}.`,
        nextNote ? `Commentaire de l'agence : ${nextNote}` : '',
      ]
        .filter(Boolean)
        .join(' '),
    },
  });

  const fullDossier = await prisma.dossier.findUniqueOrThrow({
    where: { id: existing.pilgrim.dossierId },
    include: FULL_DOSSIER_INCLUDE,
  });

  return NextResponse.json({ dossier: formatFullDossier(fullDossier) });
}
