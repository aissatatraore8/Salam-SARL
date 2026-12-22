import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_settings');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const settings = await prisma.siteSetting.findMany({
    orderBy: [{ category: 'asc' }, { key: 'asc' }],
  });

  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin('manage_settings');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      settings?: { key: string; value: string }[];
    };

    if (!Array.isArray(body.settings)) {
      return NextResponse.json({ error: 'Format invalide.' }, { status: 400 });
    }

    for (const item of body.settings) {
      if (!item.key) continue;
      await prisma.siteSetting.update({
        where: { key: item.key },
        data: { value: String(item.value) },
      });
    }

    const updated = await prisma.siteSetting.findMany({
      orderBy: [{ category: 'asc' }, { key: 'asc' }],
    });
    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error('PUT /api/admin/settings error:', error);
    return NextResponse.json(
      { error: 'Impossible de sauvegarder les paramètres.' },
      { status: 500 }
    );
  }
}
