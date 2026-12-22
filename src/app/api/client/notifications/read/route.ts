import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClientEmail } from '@/lib/clientAuth';

export async function POST() {
  const email = await getCurrentClientEmail();
  if (!email) {
    return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
  }

  await prisma.notification.updateMany({
    where: { recipientType: 'CLIENT', recipientEmail: email, isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
