import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatDossier } from '@/lib/dossiers';
import { getCurrentClient } from '@/lib/clientAuth';

export async function GET() {
  try {
    const client = await getCurrentClient();
    if (!client) {
      return NextResponse.json({ dossiers: [] });
    }

    const dossiers = await prisma.dossier.findMany({
      where: {
        OR: [{ clientId: client.id }, { email: client.email }],
      },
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
    const client = await getCurrentClient();
    if (!client) {
      return NextResponse.json(
        {
          error:
            'Vous devez être connecté ou inscrit en tant que client Salam SARL pour envoyer une demande.',
        },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      fullName?: string;
      email?: string;
      requestType?: string;
      destinationAndDates?: string;
    };

    const fullName = body.fullName?.trim() || client.fullName;
    const email = client.email;
    const requestType = body.requestType?.trim() || "Billet d'avion international";
    const destinationAndDates =
      body.destinationAndDates?.trim() || 'À préciser avec le conseiller';

    const count = await prisma.dossier.count();
    const nextNum = 42 + count;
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
        clientId: client.id,
        fullName,
        email,
        phone: client.phone,
        requestType,
        destinationAndDates,
        status: 'Soumise',
        checklist: {
          create: checklistItems,
        },
      },
      include: { checklist: { orderBy: { id: 'asc' } } },
    });

    await prisma.notification.createMany({
      data: [
        {
          dossierId: created.id,
          recipientType: 'ADMIN',
          title: `Nouvelle demande de devis (${reference})`,
          message: `${fullName} a envoyé une demande : ${requestType} — ${destinationAndDates}.`,
        },
        {
          dossierId: created.id,
          recipientType: 'CLIENT',
          recipientEmail: email,
          title: `Demande ${reference} enregistrée`,
          message: `Votre demande (${requestType}) a bien été transmise à nos conseillers Salam SARL.`,
        },
      ],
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
