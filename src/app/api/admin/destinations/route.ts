import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_destinations');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const destinations = await prisma.destination.findMany();
  return NextResponse.json({ destinations });
}

export async function POST(request: Request) {
  const auth = await requireAdmin('manage_destinations');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      city: string;
      routeCode: string;
      description: string;
      priceLabel: string;
      imageUrl?: string;
      prefillDestination?: string;
    };

    const slug =
      body.city
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-') +
      '-' +
      Date.now().toString(36).slice(-4);

    const created = await prisma.destination.create({
      data: {
        id: slug,
        city: body.city.trim(),
        routeCode: body.routeCode?.trim() || 'BKO → INT',
        description: body.description?.trim() || '',
        priceLabel: body.priceLabel?.trim() || 'Sur devis',
        imageUrl:
          body.imageUrl?.trim() ||
          'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=80',
        imageAlt: body.city.trim(),
        prefillDestination:
          body.prefillDestination?.trim() || `Bamako (BKO) → ${body.city.trim()} — Aller-retour`,
      },
    });

    return NextResponse.json({ destination: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/destinations error:', error);
    return NextResponse.json({ error: 'Impossible de créer la destination.' }, { status: 500 });
  }
}
