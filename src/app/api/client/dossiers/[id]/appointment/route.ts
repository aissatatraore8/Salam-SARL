import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClient } from '@/lib/clientAuth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import {
  formatAppointmentDateFr,
  parseAppointmentFromAdminNote,
  serializeAppointmentNote,
} from '@/lib/pilgrimage';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const client = await getCurrentClient();
    if (!client) {
      return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
    }

    const { id } = await context.params;
    const dossierId = Number.parseInt(id, 10);
    if (!Number.isFinite(dossierId)) {
      return NextResponse.json({ error: 'Identifiant dossier invalide.' }, { status: 400 });
    }

    const dossier = await prisma.dossier.findFirst({
      where: {
        id: dossierId,
        OR: [{ clientId: client.id }, { email: client.email }],
      },
    });

    if (!dossier) {
      return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });
    }

    const parsed = parseAppointmentFromAdminNote(dossier.adminNote);
    if (!parsed.appointment) {
      return NextResponse.json(
        { error: 'Aucun rendez-vous en cours sur ce dossier.' },
        { status: 400 }
      );
    }

    const body = (await request.json()) as {
      action?: 'CONFIRM' | 'RESCHEDULE';
      clientNote?: string;
    };

    if (body.action !== 'CONFIRM' && body.action !== 'RESCHEDULE') {
      return NextResponse.json({ error: 'Action invalide.' }, { status: 400 });
    }

    if (body.action === 'RESCHEDULE' && !body.clientNote?.trim()) {
      return NextResponse.json(
        { error: 'Veuillez indiquer vos disponibilités pour le report du rendez-vous.' },
        { status: 400 }
      );
    }

    const nextAppointment = {
      ...parsed.appointment,
      status: body.action === 'CONFIRM' ? ('CONFIRME' as const) : ('REPORT_DEMANDE' as const),
      clientNote: body.action === 'RESCHEDULE' ? body.clientNote?.trim() : undefined,
    };

    const updated = await prisma.dossier.update({
      where: { id: dossier.id },
      data: {
        adminNote: serializeAppointmentNote(nextAppointment, parsed.plainNote),
      },
      include: FULL_DOSSIER_INCLUDE,
    });

    const dateLabel = formatAppointmentDateFr(nextAppointment.date);
    await prisma.notification.create({
      data: {
        dossierId: updated.id,
        recipientType: 'ADMIN',
        title:
          body.action === 'CONFIRM'
            ? `RDV confirmé — ${updated.reference}`
            : `Report de RDV demandé — ${updated.reference}`,
        message:
          body.action === 'CONFIRM'
            ? `${updated.fullName} a confirmé sa présence au rendez-vous du ${dateLabel} à ${nextAppointment.time}.`
            : `${updated.fullName} demande un autre créneau pour le RDV du ${dateLabel} : « ${nextAppointment.clientNote} »`,
      },
    });

    return NextResponse.json({ dossier: formatFullDossier(updated) });
  } catch (error) {
    console.error('POST /api/client/dossiers/[id]/appointment error:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour le rendez-vous.' },
      { status: 500 }
    );
  }
}
