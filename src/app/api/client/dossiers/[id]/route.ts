import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClient } from '@/lib/clientAuth';

export async function DELETE(
  _request: Request,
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
      return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
    }

    const dossier = await prisma.dossier.findFirst({
      where: {
        id: dossierId,
        status: 'Brouillon',
        OR: [{ clientId: client.id }, { email: client.email }],
      },
    });

    if (!dossier) {
      return NextResponse.json(
        { error: 'Brouillon introuvable ou non supprimable.' },
        { status: 404 }
      );
    }

    await prisma.dossier.delete({ where: { id: dossier.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/client/dossiers/[id] error:', error);
    return NextResponse.json(
      { error: 'Impossible de supprimer ce brouillon.' },
      { status: 500 }
    );
  }
}
