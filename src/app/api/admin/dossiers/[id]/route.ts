import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import {
  formatAppointmentDateFr,
  formatFcfa,
  parseAppointmentFromAdminNote,
  serializeAppointmentNote,
  type AppointmentStatus,
  type DossierAppointment,
} from '@/lib/pilgrimage';

export async function PATCH(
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

  const existing = await prisma.dossier.findUnique({ where: { id: dossierId } });
  if (!existing) {
    return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });
  }

  const existingParsed = parseAppointmentFromAdminNote(existing.adminNote);

  const body = (await request.json()) as {
    status?: string;
    totalAmount?: number;
    adminNote?: string | null;
    appointment?: {
      date: string;
      time: string;
      message?: string;
      status?: AppointmentStatus;
    };
  };

  const data: Record<string, unknown> = {};
  if (typeof body.status === 'string' && body.status.trim()) {
    data.status = body.status.trim();
  }
  if (typeof body.totalAmount === 'number' && Number.isFinite(body.totalAmount) && body.totalAmount >= 0) {
    data.totalAmount = Math.round(body.totalAmount);
  }

  let savedAppointment: DossierAppointment | null = null;
  if (body.appointment?.date && body.appointment?.time) {
    savedAppointment = {
      date: body.appointment.date,
      time: body.appointment.time,
      status: body.appointment.status ?? 'PROPOSE',
      message: body.appointment.message?.trim() || undefined,
      clientNote:
        body.appointment.status === 'EFFECTUE'
          ? existingParsed.appointment?.clientNote
          : undefined,
    };
    data.adminNote = serializeAppointmentNote(savedAppointment, existingParsed.plainNote);
  } else if (body.adminNote !== undefined) {
    const cleanNote = body.adminNote ? body.adminNote.trim() : null;
    data.adminNote = existingParsed.appointment
      ? serializeAppointmentNote(existingParsed.appointment, cleanNote)
      : cleanNote;
  }

  const updated = await prisma.dossier.update({
    where: { id: dossierId },
    data,
    include: FULL_DOSSIER_INCLUDE,
  });

  const remaining = Math.max(0, updated.totalAmount - updated.paidAmount);

  if (savedAppointment) {
    const dateLabel = formatAppointmentDateFr(savedAppointment.date);
    if (savedAppointment.status === 'EFFECTUE') {
      await prisma.notification.create({
        data: {
          dossierId: updated.id,
          recipientType: 'CLIENT',
          recipientEmail: updated.email.toLowerCase(),
          title: `Rendez-vous effectué — Demande ${updated.reference}`,
          message: `Votre rendez-vous du ${dateLabel} à ${savedAppointment.time} a bien été enregistré comme effectué par l'agence Salam SARL.`,
        },
      });
    } else {
      await prisma.notification.create({
        data: {
          dossierId: updated.id,
          recipientType: 'CLIENT',
          recipientEmail: updated.email.toLowerCase(),
          title: `Rendez-vous proposé — Demande ${updated.reference}`,
          message: [
            `Salam SARL vous propose un rendez-vous le ${dateLabel} à ${savedAppointment.time} à l'agence pour finaliser vos démarches.`,
            remaining > 0 ? `Montant restant dû : ${formatFcfa(remaining)}.` : '',
            savedAppointment.message || '',
          ]
            .filter(Boolean)
            .join(' '),
        },
      });
    }
  } else if (data.status === 'Validée' && data.status !== existing.status) {
    await prisma.notification.create({
      data: {
        dossierId: updated.id,
        recipientType: 'CLIENT',
        recipientEmail: updated.email.toLowerCase(),
        title: `Demande ${updated.reference} acceptée !`,
        message: [
          `Votre demande ${updated.reference} a été acceptée.`,
          remaining > 0 ? `Montant total dû : ${formatFcfa(remaining)}.` : '',
          "L'équipe Salam SARL vous proposera très prochainement une date de rendez-vous pour finaliser vos démarches.",
        ]
          .filter(Boolean)
          .join(' '),
      },
    });
  } else if (
    (data.status && data.status !== existing.status) ||
    (body.adminNote !== undefined &&
      (body.adminNote?.trim() || null) !== (existingParsed.plainNote ?? null))
  ) {
    const updatedParsed = parseAppointmentFromAdminNote(updated.adminNote);
    await prisma.notification.create({
      data: {
        dossierId: updated.id,
        recipientType: 'CLIENT',
        recipientEmail: updated.email.toLowerCase(),
        title: `Mise à jour de votre demande ${updated.reference}`,
        message: [
          `Statut actuel : ${updated.status}.`,
          updatedParsed.plainNote ? `Message de l'agence : ${updatedParsed.plainNote}` : '',
        ]
          .filter(Boolean)
          .join(' '),
      },
    });
  }

  return NextResponse.json({ dossier: formatFullDossier(updated) });
}

export async function DELETE(
  _request: Request,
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

  await prisma.dossier.delete({ where: { id: dossierId } });
  return NextResponse.json({ ok: true });
}
