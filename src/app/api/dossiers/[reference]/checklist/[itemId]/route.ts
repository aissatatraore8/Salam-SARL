import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDossier } from '@/lib/dossiers';

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ reference: string; itemId: string }> }
) {
  try {
    const { reference, itemId } = await context.params;

    const dossier = await prisma.dossier.findUnique({
      where: { reference },
      include: { checklist: true },
    });

    if (!dossier) {
      return NextResponse.json({ error: 'Dossier introuvable.' }, { status: 404 });
    }

    const item = dossier.checklist.find((entry) => entry.code === itemId);
    if (!item) {
      return NextResponse.json({ error: 'Élément de checklist introuvable.' }, { status: 404 });
    }

    await prisma.checklistItem.update({
      where: { id: item.id },
      data: { completed: !item.completed },
    });

    const updated = await prisma.dossier.findUniqueOrThrow({
      where: { reference },
      include: { checklist: { orderBy: { id: 'asc' } } },
    });

    return NextResponse.json({ dossier: formatDossier(updated) });
  } catch (error) {
    console.error('PATCH /api/dossiers/[reference]/checklist/[itemId] error:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour la checklist.' },
      { status: 500 }
    );
  }
}
