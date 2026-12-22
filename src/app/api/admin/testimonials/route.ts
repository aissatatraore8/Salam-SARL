import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_testimonials');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const testimonials = await prisma.testimonial.findMany();
  return NextResponse.json({ testimonials });
}

export async function POST(request: Request) {
  const auth = await requireAdmin('manage_testimonials');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      quote: string;
      author: string;
      context: string;
      dateLabel?: string;
    };

    const id = 'avis-' + Date.now().toString(36);
    const created = await prisma.testimonial.create({
      data: {
        id,
        quote: body.quote.trim(),
        author: body.author.trim(),
        context: body.context?.trim() || 'Bamako · Client Salam SARL',
        dateLabel: body.dateLabel?.trim() || '2026',
      },
    });

    return NextResponse.json({ testimonial: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/testimonials error:', error);
    return NextResponse.json({ error: "Impossible d'ajouter le témoignage." }, { status: 500 });
  }
}
