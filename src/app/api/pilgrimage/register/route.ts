import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentClient } from '@/lib/clientAuth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import { savePrivateFile } from '@/lib/fileStorage';
import {
  DOCUMENT_TYPES,
  isPassportExpired,
  isPilgrimInfoComplete,
  parsePriceFcfa,
} from '@/lib/pilgrimage';

interface PilgrimInput {
  id?: number;
  firstName: string;
  lastName: string;
  relationship: string;
  isResponsible?: boolean;
  gender: string;
  birthDate: string;
  nationality?: string;
  passportNumber?: string;
  passportExpiry?: string;
  phone?: string;
  roomPreference?: string;
}

interface RegisterPayload {
  isDraft?: boolean;
  draftDossierId?: number | null;
  pilgrimageType: 'HADJ' | 'OUMRAH';
  registrationMode: 'INDIVIDUELLE' | 'FAMILIALE';
  packageId?: string | null;
  periodLabel: string;
  responsible: {
    fullName: string;
    email: string;
    phone: string;
    accessCode?: string;
  };
  pilgrims: PilgrimInput[];
}

export async function POST(request: Request) {
  try {
    const client = await getCurrentClient();
    if (!client) {
      return NextResponse.json(
        {
          error:
            'Vous devez être connecté ou inscrit en tant que client Salam SARL pour enregistrer une inscription.',
        },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const rawPayload = formData.get('payload');
    if (typeof rawPayload !== 'string') {
      return NextResponse.json({ error: 'Données de demande manquantes.' }, { status: 400 });
    }

    const payload = JSON.parse(rawPayload) as RegisterPayload;
    const isDraft = Boolean(payload.isDraft);
    const pilgrimageType = payload.pilgrimageType === 'HADJ' ? 'HADJ' : 'OUMRAH';
    const registrationMode =
      payload.registrationMode === 'FAMILIALE' || (payload.pilgrims?.length ?? 0) > 1
        ? 'FAMILIALE'
        : 'INDIVIDUELLE';

    const respName = payload.responsible?.fullName?.trim() || client.fullName || client.email;
    const respEmail = client.email;
    const respPhone = payload.responsible?.phone?.trim() || client.phone || '';

    if (!Array.isArray(payload.pilgrims) || payload.pilgrims.length === 0) {
      return NextResponse.json(
        { error: 'Veuillez ajouter au moins un pèlerin participant.' },
        { status: 400 }
      );
    }

    if (!isDraft) {
      if (respName.length < 2) {
        return NextResponse.json(
          { error: 'Veuillez renseigner le nom complet du responsable de la demande.' },
          { status: 400 }
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(respEmail)) {
        return NextResponse.json(
          { error: 'Veuillez saisir une adresse e-mail valide.' },
          { status: 400 }
        );
      }
      if (respPhone.length < 6) {
        return NextResponse.json(
          { error: 'Veuillez renseigner un numéro de téléphone / WhatsApp valide.' },
          { status: 400 }
        );
      }

      for (let i = 0; i < payload.pilgrims.length; i++) {
        const p = payload.pilgrims[i];
        if (!p.firstName?.trim() || !p.lastName?.trim() || !p.birthDate?.trim()) {
          return NextResponse.json(
            {
              error: `Veuillez renseigner le prénom, le nom et la date de naissance du pèlerin n°${i + 1}.`,
            },
            { status: 400 }
          );
        }
        if (isPassportExpired(p.passportExpiry)) {
          return NextResponse.json(
            {
              error: `Le passeport de ${p.firstName.trim()} ${p.lastName.trim()} est expiré. Veuillez fournir un passeport en cours de validité.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const selectedPkg = payload.packageId
      ? await prisma.omraPackage.findUnique({ where: { id: payload.packageId } })
      : null;

    const unitPrice = selectedPkg
      ? parsePriceFcfa(selectedPkg.priceLabel)
      : pilgrimageType === 'HADJ'
        ? 3600000
        : 1250000;
    const totalAmount = unitPrice * payload.pilgrims.length;
    const targetStatus = isDraft ? 'Brouillon' : 'Soumise';

    const requestType =
      pilgrimageType === 'HADJ' ? 'Pré-inscription Hadj' : 'Forfait Oumrah';
    const destinationAndDates = [
      selectedPkg ? selectedPkg.title : pilgrimageType === 'HADJ' ? 'Hadj' : 'Oumrah',
      payload.periodLabel?.trim() || 'Période à confirmer',
      `${payload.pilgrims.length} pèlerin${payload.pilgrims.length > 1 ? 's' : ''}`,
    ].join(' — ');

    let dossierId: number;
    let reference: string;
    let savedPilgrims: { id: number }[] = [];

    // Update existing draft if draftDossierId is provided and owned by this client
    if (payload.draftDossierId) {
      const existing = await prisma.dossier.findFirst({
        where: {
          id: payload.draftDossierId,
          status: 'Brouillon',
          OR: [{ clientId: client.id }, { email: client.email }],
        },
        include: { pilgrims: { orderBy: { id: 'asc' } } },
      });

      if (!existing) {
        return NextResponse.json(
          { error: 'Brouillon introuvable ou déjà soumis.' },
          { status: 404 }
        );
      }

      dossierId = existing.id;
      reference = existing.reference;

      await prisma.dossier.update({
        where: { id: existing.id },
        data: {
          fullName: respName,
          phone: respPhone || null,
          requestType,
          destinationAndDates,
          status: targetStatus,
          pilgrimageType,
          registrationMode,
          packageId: selectedPkg?.id ?? null,
          periodLabel: payload.periodLabel?.trim() || 'Période à confirmer',
          totalAmount,
        },
      });

      const existingIds = new Set(existing.pilgrims.map((p) => p.id));
      const keptIds = new Set<number>();
      savedPilgrims = [];

      for (let idx = 0; idx < payload.pilgrims.length; idx++) {
        const p = payload.pilgrims[idx];
        const data = {
          reference: `${reference}-P${idx + 1}`,
          firstName: p.firstName?.trim() || '',
          lastName: p.lastName?.trim() || '',
          relationship:
            p.relationship?.trim() || (p.isResponsible ? 'Responsable' : 'Participant'),
          isResponsible: Boolean(p.isResponsible),
          gender: p.gender === 'F' ? 'F' : 'M',
          birthDate: p.birthDate?.trim() || '',
          nationality: p.nationality?.trim() || 'Malienne',
          passportNumber: p.passportNumber?.trim() || null,
          passportExpiry: p.passportExpiry?.trim() || null,
          phone: p.phone?.trim() || null,
          roomPreference: p.roomPreference?.trim() || 'Quadruple',
          status: isDraft
            ? isPilgrimInfoComplete(p, respPhone)
              ? 'Complet'
              : 'En cours'
            : 'Soumise',
        };

        if (p.id && existingIds.has(p.id)) {
          const updated = await prisma.pilgrim.update({
            where: { id: p.id },
            data,
            select: { id: true },
          });
          keptIds.add(updated.id);
          savedPilgrims.push(updated);
        } else {
          const created = await prisma.pilgrim.create({
            data: { ...data, dossierId: existing.id },
            select: { id: true },
          });
          keptIds.add(created.id);
          savedPilgrims.push(created);
        }
      }

      // Remove pilgrims dropped from the draft
      const toDelete = existing.pilgrims
        .filter((p) => !keptIds.has(p.id))
        .map((p) => p.id);
      if (toDelete.length > 0) {
        await prisma.pilgrim.deleteMany({ where: { id: { in: toDelete } } });
      }
    } else {
      const count = await prisma.dossier.count();
      const year = new Date().getFullYear();
      reference = `SAL-${year}-${String(42 + count).padStart(4, '0')}`;

      const createdDossier = await prisma.dossier.create({
        data: {
          reference,
          clientId: client.id,
          fullName: respName,
          email: respEmail,
          phone: respPhone || null,
          requestType,
          destinationAndDates,
          status: targetStatus,
          pilgrimageType,
          registrationMode,
          packageId: selectedPkg?.id ?? null,
          periodLabel: payload.periodLabel?.trim() || 'Période à confirmer',
          totalAmount,
          paidAmount: 0,
          checklist: {
            create: [
              { code: 'pass', label: 'Passeport valide (6 mois minimum)', completed: false },
              {
                code: 'vax',
                label: 'Carnet de vaccination (Méningite & Fièvre jaune)',
                completed: false,
              },
              { code: 'photo', label: "2 photos d'identité sur fond blanc", completed: false },
            ],
          },
          pilgrims: {
            create: payload.pilgrims.map((p, idx) => ({
              reference: `${reference}-P${idx + 1}`,
              firstName: p.firstName?.trim() || '',
              lastName: p.lastName?.trim() || '',
              relationship:
                p.relationship?.trim() || (p.isResponsible ? 'Responsable' : 'Participant'),
              isResponsible: Boolean(p.isResponsible),
              gender: p.gender === 'F' ? 'F' : 'M',
              birthDate: p.birthDate?.trim() || '',
              nationality: p.nationality?.trim() || 'Malienne',
              passportNumber: p.passportNumber?.trim() || null,
              passportExpiry: p.passportExpiry?.trim() || null,
              phone: p.phone?.trim() || null,
              roomPreference: p.roomPreference?.trim() || 'Quadruple',
              status: isDraft
                ? isPilgrimInfoComplete(p, respPhone)
                  ? 'Complet'
                  : 'En cours'
                : 'Soumise',
            })),
          },
        },
        include: { pilgrims: { orderBy: { id: 'asc' }, select: { id: true } } },
      });

      dossierId = createdDossier.id;
      savedPilgrims = createdDossier.pilgrims;
    }

    // Save newly uploaded documents per pilgrim (field name: doc_<pilgrimIndex>_<docType>)
    let uploadedDocsCount = 0;
    for (let i = 0; i < savedPilgrims.length; i++) {
      const pilgrim = savedPilgrims[i];
      for (const docDef of DOCUMENT_TYPES) {
        const entry = formData.get(`doc_${i}_${docDef.key}`);
        if (entry instanceof File && entry.size > 0) {
          const saved = await savePrivateFile(reference, entry);
          await prisma.pilgrimDocument.create({
            data: {
              pilgrimId: pilgrim.id,
              docType: docDef.key,
              label: docDef.label,
              fileName: saved.fileName,
              storedPath: saved.storedPath,
              mimeType: saved.mimeType,
              fileSize: saved.fileSize,
              status: 'EN_ATTENTE',
            },
          });
          uploadedDocsCount++;
        }
      }
    }

    // Only notify ADMIN and CLIENT on real submission (not on drafts)
    if (!isDraft) {
      await prisma.notification.createMany({
        data: [
          {
            dossierId,
            recipientType: 'ADMIN',
            title: `Nouvelle inscription ${pilgrimageType} (${registrationMode})`,
            message: `${respName} a soumis la demande ${reference} pour ${savedPilgrims.length} pèlerin(s) (${uploadedDocsCount} document(s) joint(s)).`,
          },
          {
            dossierId,
            recipientType: 'CLIENT',
            recipientEmail: respEmail,
            title: `Demande ${reference} bien enregistrée`,
            message: `Votre inscription ${pilgrimageType} pour ${savedPilgrims.length} participant(s) a été soumise. Conservez votre référence ${reference} pour suivre l'avancement dans Mon espace.`,
          },
        ],
      });
    }

    const full = await prisma.dossier.findUniqueOrThrow({
      where: { id: dossierId },
      include: FULL_DOSSIER_INCLUDE,
    });

    return NextResponse.json(
      { dossier: formatFullDossier(full), isDraft },
      { status: payload.draftDossierId ? 200 : 201 }
    );
  } catch (error) {
    console.error('POST /api/pilgrimage/register error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur lors de l'enregistrement de votre inscription.",
      },
      { status: 500 }
    );
  }
}
