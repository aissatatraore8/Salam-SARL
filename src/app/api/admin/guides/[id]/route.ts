import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_guides');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;

  const updated = await prisma.guideArticle.update({
    where: { id },
    data: {
      ...(typeof body.category === 'string' && { category: body.category }),
      ...(typeof body.title === 'string' && { title: body.title }),
      ...(typeof body.excerpt === 'string' && { excerpt: body.excerpt }),
      ...(typeof body.readTime === 'string' && { readTime: body.readTime }),
    },
  });

  return NextResponse.json({ guide: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin('manage_guides');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const { id } = await context.params;
  await prisma.guideArticle.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
