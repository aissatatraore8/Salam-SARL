import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClient } from '@/lib/clientAuth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';

export async function GET() {
  const client = await getCurrentClient();
  if (!client) {
    return NextResponse.json({
      authenticated: false,
      client: null,
      dossiers: [],
      notifications: [],
    });
  }

  const [dossiers, notifications] = await Promise.all([
    prisma.dossier.findMany({
      where: {
        OR: [{ clientId: client.id }, { email: client.email }],
      },
      include: FULL_DOSSIER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.findMany({
      where: { recipientType: 'CLIENT', recipientEmail: client.email },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    authenticated: true,
    client,
    dossiers: dossiers.map(formatFullDossier),
    notifications: notifications.map((n) => ({
      id: n.id,
      dossierId: n.dossierId,
      recipientType: n.recipientType,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
  });
}
