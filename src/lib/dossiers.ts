import type {
  ChecklistItem,
  Dossier,
  OmraPackage,
  Payment,
  Pilgrim,
  PilgrimDocument,
} from '@prisma/client';
import type { ClientDossier, QuoteRequestType } from '@/data/salamData';
import type { FullDossierDTO } from './pilgrimage';

export type DossierWithChecklist = Dossier & {
  checklist: ChecklistItem[];
};

export type DossierWithFullRelations = Dossier & {
  omraPackage?: OmraPackage | null;
  checklist: ChecklistItem[];
  pilgrims: (Pilgrim & { documents: PilgrimDocument[] })[];
  payments: Payment[];
};

export const FULL_DOSSIER_INCLUDE = {
  omraPackage: true,
  checklist: { orderBy: { id: 'asc' as const } },
  pilgrims: {
    orderBy: { id: 'asc' as const },
    include: {
      documents: { orderBy: { uploadedAt: 'desc' as const } },
    },
  },
  payments: { orderBy: { paidAt: 'desc' as const } },
};

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatDossier(dossier: DossierWithChecklist): ClientDossier {
  return {
    reference: dossier.reference,
    fullName: dossier.fullName,
    email: dossier.email,
    requestType: dossier.requestType as QuoteRequestType,
    destinationAndDates: dossier.destinationAndDates,
    createdAt: dateFormatter.format(dossier.createdAt),
    status: dossier.status as ClientDossier['status'],
    checklist: dossier.checklist.map((item) => ({
      id: item.code,
      label: item.label,
      completed: item.completed,
    })),
  };
}

export function formatFullDossier(dossier: DossierWithFullRelations): FullDossierDTO {
  return {
    id: dossier.id,
    reference: dossier.reference,
    fullName: dossier.fullName,
    email: dossier.email,
    phone: dossier.phone,
    requestType: dossier.requestType,
    destinationAndDates: dossier.destinationAndDates,
    status: dossier.status,
    pilgrimageType: dossier.pilgrimageType,
    registrationMode: dossier.registrationMode,
    packageId: dossier.packageId,
    packageTitle: dossier.omraPackage?.title ?? null,
    periodLabel: dossier.periodLabel,
    totalAmount: dossier.totalAmount,
    paidAmount: dossier.paidAmount,
    remainingAmount: Math.max(0, dossier.totalAmount - dossier.paidAmount),
    adminNote: dossier.adminNote,
    createdAt: dateFormatter.format(dossier.createdAt),
    checklist: dossier.checklist.map((item) => ({
      id: item.code,
      label: item.label,
      completed: item.completed,
    })),
    pilgrims: dossier.pilgrims.map((p) => ({
      id: p.id,
      reference: p.reference,
      firstName: p.firstName,
      lastName: p.lastName,
      relationship: p.relationship,
      isResponsible: p.isResponsible,
      gender: p.gender,
      birthDate: p.birthDate,
      nationality: p.nationality,
      passportNumber: p.passportNumber,
      passportExpiry: p.passportExpiry,
      phone: p.phone,
      roomPreference: p.roomPreference,
      status: p.status,
      adminComment: p.adminComment,
      documents: p.documents.map((doc) => ({
        id: doc.id,
        docType: doc.docType,
        label: doc.label,
        fileName: doc.fileName,
        mimeType: doc.mimeType,
        fileSize: doc.fileSize,
        status: doc.status,
        reviewNote: doc.reviewNote,
        uploadedAt: doc.uploadedAt.toISOString(),
      })),
    })),
    payments: dossier.payments.map((pay) => ({
      id: pay.id,
      amount: pay.amount,
      method: pay.method,
      reference: pay.reference,
      note: pay.note,
      paidAt: pay.paidAt.toISOString(),
      recordedBy: pay.recordedBy,
    })),
  };
}
