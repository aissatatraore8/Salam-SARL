import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_testimonials');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;

  const updated = await prisma.testimonial.update({
    where: { id },
    data: {
      ...(typeof body.quote === 'string' && { quote: body.quote }),
      ...(typeof body.author === 'string' && { author: body.author }),
      ...(typeof body.context === 'string' && { context: body.context }),
      ...(typeof body.dateLabel === 'string' && { dateLabel: body.dateLabel }),
    },
  });

  return NextResponse.json({ testimonial: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_testimonials');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  await prisma.testimonial.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
