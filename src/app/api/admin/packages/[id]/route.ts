import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_packages');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;

  const updated = await prisma.omraPackage.update({
    where: { id },
    data: {
      ...(typeof body.badge === 'string' && { badge: body.badge }),
      ...(typeof body.badgeVariant === 'string' && { badgeVariant: body.badgeVariant }),
      ...(typeof body.title === 'string' && { title: body.title }),
      ...(typeof body.duration === 'string' && { duration: body.duration }),
      ...(typeof body.subtitle === 'string' && { subtitle: body.subtitle }),
      ...(typeof body.priceLabel === 'string' && { priceLabel: body.priceLabel }),
      ...(typeof body.imageUrl === 'string' && { imageUrl: body.imageUrl }),
      ...(Array.isArray(body.features) && { features: body.features }),
    },
  });

  return NextResponse.json({ pkg: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_packages');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  await prisma.omraPackage.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
