import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const auth = await requireAdmin('manage_guides');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  const guides = await prisma.guideArticle.findMany();
  return NextResponse.json({ guides });
}

export async function POST(request: Request) {
  const auth = await requireAdmin('manage_guides');
  if (!auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }

  try {
    const body = (await request.json()) as {
      category: string;
      title: string;
      excerpt: string;
      readTime?: string;
      sections?: { heading: string; points: string[] }[];
    };

    const id = 'guide-' + Date.now().toString(36);
    const created = await prisma.guideArticle.create({
      data: {
        id,
        category: body.category?.trim() || 'Conseils',
        title: body.title.trim(),
        excerpt: body.excerpt?.trim() || '',
        readTime: body.readTime?.trim() || 'Lire le guide · 4 min',
        sections: Array.isArray(body.sections) ? body.sections : [],
      },
    });

    return NextResponse.json({ guide: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/admin/guides error:', error);
    return NextResponse.json({ error: 'Impossible de créer le guide.' }, { status: 500 });
  }
}
