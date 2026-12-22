import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentAdmin } from '@/lib/auth';
import { getCurrentClientEmail } from '@/lib/clientAuth';
import { hasPermission } from '@/lib/permissions';
import { readPrivateFile } from '@/lib/fileStorage';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const docId = Number(id);
    if (!Number.isInteger(docId)) {
      return NextResponse.json({ error: 'ID document invalide.' }, { status: 400 });
    }

    const doc = await prisma.pilgrimDocument.findUnique({
      where: { id: docId },
      include: {
        pilgrim: {
          include: { dossier: true },
        },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: 'Document introuvable.' }, { status: 404 });
    }

    // Strict privacy check: allow ONLY authorized Admin OR the owning Client
    const admin = await getCurrentAdmin();
    const isAuthorizedAdmin = admin ? hasPermission(admin, 'manage_dossiers') : false;

    const clientEmail = await getCurrentClientEmail();
    const isOwningClient =
      Boolean(clientEmail) &&
      doc.pilgrim.dossier.email.toLowerCase() === clientEmail!.toLowerCase();

    if (!isAuthorizedAdmin && !isOwningClient) {
      return NextResponse.json(
        { error: 'Accès refusé. Ce document est privé.' },
        { status: 403 }
      );
    }

    const buffer = await readPrivateFile(doc.storedPath);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': doc.mimeType || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${encodeURIComponent(doc.fileName)}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('GET /api/documents/[id] error:', error);
    return NextResponse.json(
      { error: 'Impossible de charger ce document.' },
      { status: 500 }
    );
  }
}
