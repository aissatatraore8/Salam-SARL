import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_destinations');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;

  const updated = await prisma.destination.update({
    where: { id },
    data: {
      ...(typeof body.city === 'string' && { city: body.city }),
      ...(typeof body.routeCode === 'string' && { routeCode: body.routeCode }),
      ...(typeof body.description === 'string' && { description: body.description }),
      ...(typeof body.priceLabel === 'string' && { priceLabel: body.priceLabel }),
      ...(typeof body.imageUrl === 'string' && { imageUrl: body.imageUrl }),
    },
  });

  return NextResponse.json({ destination: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_destinations');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  await prisma.destination.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
