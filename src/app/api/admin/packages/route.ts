import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_packages');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const packages = await prisma.omraPackage.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ packages });
}

export async function POST(request: Request) {
  const auth = await requireAdmin('manage_packages');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      badge: string;
      badgeVariant?: string;
      title: string;
      duration: string;
      subtitle: string;
      priceLabel: string;
      imageUrl?: string;
      imageAlt?: string;
      features?: string[];
      quoteType?: string;
      prefillDestination?: string;
      includedItems?: string[];
    };

    const slug =
      body.id?.trim() ||
      body.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
        '-' +
        Date.now().toString(36).slice(-4);

    const created = await prisma.omraPackage.create({
      data: {
        id: slug,
        badge: body.badge?.trim() || 'Nouveau forfait',
        badgeVariant: body.badgeVariant === 'secondary' ? 'secondary' : 'primary',
        title: body.title.trim(),
        duration: body.duration?.trim() || '10J / 09N',
        subtitle: body.subtitle?.trim() || '',
        priceLabel: body.priceLabel?.trim() || 'Sur devis',
        imageUrl:
          body.imageUrl?.trim() ||
          'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=80',
        imageAlt: body.imageAlt?.trim() || body.title.trim(),
        features: Array.isArray(body.features) ? body.features : [],
        quoteType: body.quoteType?.trim() || 'Forfait Oumrah',
        prefillDestination: body.prefillDestination?.trim() || body.title.trim(),
        itinerary: [],
        includedItems: Array.isArray(body.includedItems) ? body.includedItems : [],
      },
    });

    return NextResponse.json({ pkg: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/packages error:', error);
    return NextResponse.json({ error: 'Impossible de créer le forfait.' }, { status: 500 });
  }
}
