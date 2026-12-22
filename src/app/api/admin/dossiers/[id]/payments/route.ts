import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import { formatFcfa } from '@/lib/pilgrimage';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const dossierId = Number(id);
  if (!Number.isInteger(dossierId)) {
    return NextResponse.json({ error: 'ID dossier invalide.' }, { status: 400 });
  }

  const dossier = await prisma.dossier.findUnique({ where: { id: dossierId } });
  if (!dossier) {
    return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });
  }

  const body = (await request.json()) as {
    amount?: number;
    method?: string;
    reference?: string;
    note?: string;
  };

  const amount = Math.round(Number(body.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: 'Veuillez saisir un montant de paiement valide.' },
      { status: 400 }
    );
  }

  const method = body.method?.trim() || 'Espèces en agence';

  await prisma.payment.create({
    data: {
      dossierId,
      amount,
      method,
      reference: body.reference?.trim() || null,
      note: body.note?.trim() || null,
      recordedBy: auth.user.fullName,
    },
  });

  const aggregate = await prisma.payment.aggregate({
    where: { dossierId },
    _sum: { amount: true },
  });
  const totalPaid = aggregate._sum.amount ?? 0;

  let nextStatus = dossier.status;
  if (dossier.totalAmount > 0) {
    nextStatus = totalPaid >= dossier.totalAmount ? 'Payée' : 'Paiement partiel';
  } else {
    nextStatus = 'Paiement partiel';
  }

  const updated = await prisma.dossier.update({
    where: { id: dossierId },
    data: {
      paidAmount: totalPaid,
      status: nextStatus,
    },
    include: FULL_DOSSIER_INCLUDE,
  });

  const remaining = Math.max(0, updated.totalAmount - updated.paidAmount);
  await prisma.notification.create({
    data: {
      dossierId: updated.id,
      recipientType: 'CLIENT',
      recipientEmail: updated.email.toLowerCase(),
      title: `Paiement enregistré (${updated.reference})`,
      message: `Un règlement de ${formatFcfa(amount)} (${method}) a été enregistré. Total payé : ${formatFcfa(updated.paidAmount)}. Reste à payer : ${formatFcfa(remaining)}.`,
    },
  });

  return NextResponse.json({ dossier: formatFullDossier(updated) }, { status: 201 });
}
