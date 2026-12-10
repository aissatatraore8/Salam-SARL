import type { ChecklistItem, Dossier } from '@prisma/client';
import type { ClientDossier, QuoteRequestType } from '@/data/salamData';

export type DossierWithChecklist = Dossier & {
  checklist: ChecklistItem[];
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
