import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDossier } from '@/lib/dossiers';

export async function GET() {
  try {
    const dossiers = await prisma.dossier.findMany({
      include: { checklist: { orderBy: { id: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      dossiers: dossiers.map(formatDossier),
    });
  } catch (error) {
    console.error('GET /api/dossiers error:', error);
    return NextResponse.json(
      { error: 'Impossible de charger les dossiers depuis MySQL.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      requestType?: string;
      destinationAndDates?: string;
    };

    const fullName = body.fullName?.trim() ?? '';
    const email = body.email?.trim() ?? '';
    const requestType = body.requestType?.trim() || "Billet d'avion international";
    const destinationAndDates =
      body.destinationAndDates?.trim() || 'À préciser avec le conseiller';

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'Veuillez renseigner votre nom complet.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Veuillez saisir une adresse e-mail valide.' },
        { status: 400 }
      );
    }

    const count = await prisma.dossier.count();
    const nextNum = 41 + count + 1;
    const reference = `SAL-${new Date().getFullYear()}-${String(nextNum).padStart(4, '0')}`;

    const isPilgrimage =
      requestType === 'Forfait Oumrah' || requestType === 'Pré-inscription Hadj 2027';

    const checklistItems = isPilgrimage
      ? [
          { code: 'pass', label: 'Passeport valide (6 mois minimum)', completed: false },
          {
            code: 'vax',
            label: 'Carnet de vaccination (Méningite & Fièvre jaune)',
            completed: false,
          },
          { code: 'photo', label: "2 photos d'identité sur fond blanc", completed: false },
        ]
      : [
          { code: 'pass', label: 'Copie du passeport en cours de validité', completed: false },
          { code: 'dates', label: 'Confirmation des dates flexibles', completed: true },
        ];

    const created = await prisma.dossier.create({
      data: {
        reference,
        fullName,
        email,
        requestType,
        destinationAndDates,
        status: 'Dossier enregistré',
        checklist: {
          create: checklistItems,
        },
      },
      include: { checklist: { orderBy: { id: 'asc' } } },
    });

    return NextResponse.json(
      { dossier: formatDossier(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/dossiers error:', error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement du dossier dans MySQL." },
      { status: 500 }
    );
  }
}
