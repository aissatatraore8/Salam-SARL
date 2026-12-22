import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const notifications = await prisma.notification.findMany({
    where: { recipientType: 'ADMIN' },
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  return NextResponse.json({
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

export async function POST() {
  const auth = await requireAdmin('manage_dossiers');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  await prisma.notification.updateMany({
    where: { recipientType: 'ADMIN', isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
