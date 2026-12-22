import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClient, serializeClient } from '@/lib/clientAuth';

export async function PATCH(request: Request) {
  try {
    const client = await getCurrentClient();
    if (!client) {
      return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
    }

    const body = (await request.json()) as {
      fullName?: string;
      phone?: string;
    };

    const fullName = body.fullName?.trim() ?? '';
    const phone = body.phone?.trim() ?? '';

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom complet.' },
        { status: 400 }
      );
    }
    if (phone.length < 6) {
      return NextResponse.json(
        { error: 'Veuillez renseigner un numéro de téléphone / WhatsApp valide.' },
        { status: 400 }
      );
    }

    const updated = await prisma.client.update({
      where: { id: client.id },
      data: { fullName, phone },
    });

    return NextResponse.json({ client: serializeClient(updated) });
  } catch (error) {
    console.error('PATCH /api/client/profile error:', error);
    return NextResponse.json(
      { error: 'Impossible de mettre à jour votre profil.' },
      { status: 500 }
    );
  }
}
