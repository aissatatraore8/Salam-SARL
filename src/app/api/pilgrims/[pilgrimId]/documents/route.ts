import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClientEmail } from '@/lib/clientAuth';
import { deletePrivateFile, savePrivateFile } from '@/lib/fileStorage';
import { DOCUMENT_TYPES } from '@/lib/pilgrimage';

export async function POST(
  request: Request,
  context: { params: Promise<{ pilgrimId: string }> }
) {
  try {
    const clientEmail = await getCurrentClientEmail();
    if (!clientEmail) {
      return NextResponse.json({ error: 'Authentification client requise.' }, { status: 401 });
    }

    const { pilgrimId } = await context.params;
    const id = Number(pilgrimId);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: 'Identifiant pèlerin invalide.' }, { status: 400 });
    }

    const pilgrim = await prisma.pilgrim.findUnique({
      where: { id },
      include: { dossier: true },
    });

    if (!pilgrim || pilgrim.dossier.email.toLowerCase() !== clientEmail.toLowerCase()) {
      return NextResponse.json({ error: 'Accès non autorisé à ce dossier.' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const docType = String(formData.get('docType') || 'OTHER');
    const replaceDocumentId = formData.get('replaceDocumentId')
      ? Number(formData.get('replaceDocumentId'))
      : null;

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Veuillez sélectionner un fichier valide.' }, { status: 400 });
    }

    const docDef = DOCUMENT_TYPES.find((d) => d.key === docType);
    const label = docDef?.label ?? 'Document complémentaire';

    const saved = await savePrivateFile(pilgrim.dossier.reference, file);
    let savedDoc;

    if (replaceDocumentId && Number.isInteger(replaceDocumentId)) {
      const existing = await prisma.pilgrimDocument.findFirst({
        where: { id: replaceDocumentId, pilgrimId: pilgrim.id },
      });
      if (existing) {
        await deletePrivateFile(existing.storedPath);
        savedDoc = await prisma.pilgrimDocument.update({
          where: { id: existing.id },
          data: {
            fileName: saved.fileName,
            storedPath: saved.storedPath,
            mimeType: saved.mimeType,
            fileSize: saved.fileSize,
            status: 'EN_ATTENTE',
            reviewNote: null,
            uploadedAt: new Date(),
          },
        });
      }
    }

    if (!savedDoc) {
      savedDoc = await prisma.pilgrimDocument.create({
        data: {
          pilgrimId: pilgrim.id,
          docType,
          label,
          fileName: saved.fileName,
          storedPath: saved.storedPath,
          mimeType: saved.mimeType,
          fileSize: saved.fileSize,
          status: 'EN_ATTENTE',
        },
      });
    }

    // If pilgrim or dossier was awaiting completion, move back to verification
    if (pilgrim.status === 'Informations ou documents à compléter') {
      await prisma.pilgrim.update({
        where: { id: pilgrim.id },
        data: { status: 'En cours de vérification' },
      });
    }
    if (pilgrim.dossier.status === 'Informations ou documents à compléter') {
      await prisma.dossier.update({
        where: { id: pilgrim.dossierId },
        data: { status: 'En cours de vérification' },
      });
    }

    // Notify ADMIN of client upload / correction
    await prisma.notification.create({
      data: {
        dossierId: pilgrim.dossierId,
        recipientType: 'ADMIN',
        title: replaceDocumentId
          ? `Document corrigé (${pilgrim.reference})`
          : `Nouveau document ajouté (${pilgrim.reference})`,
        message: `${pilgrim.dossier.fullName} a ${replaceDocumentId ? 'remplacé' : 'ajouté'} « ${label} » pour le pèlerin ${pilgrim.firstName} ${pilgrim.lastName}.`,
      },
    });

    return NextResponse.json({ document: savedDoc }, { status: 201 });
  } catch (error) {
    console.error('POST /api/pilgrims/[pilgrimId]/documents error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Impossible d'envoyer le document.",
      },
      { status: 500 }
    );
  }
}
