export const PILGRIMAGE_STATUSES = [
  'Soumise',
  'En cours de vérification',
  'Informations ou documents à compléter',
  'Validée',
  'En attente de paiement',
  'Paiement partiel',
  'Payée',
  'Confirmée',
  'Refusée',
] as const;

export type PilgrimageStatus = (typeof PILGRIMAGE_STATUSES)[number];

export const DOCUMENT_TYPES = [
  { key: 'PASSPORT', label: 'Passeport biométrique (page identité)', required: true },
  { key: 'PHOTO', label: "Photo d'identité sur fond blanc", required: true },
  { key: 'VACCINATION', label: 'Carnet de vaccination (Méningite / Fièvre jaune)', required: true },
  { key: 'ID_CARD', label: "Pièce d'identité / Carte NINA (optionnel)", required: false },
  { key: 'OTHER', label: 'Autre justificatif (acte de mariage, autorisation...)', required: false },
] as const;

export type DocumentTypeKey = (typeof DOCUMENT_TYPES)[number]['key'];

export const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  EN_ATTENTE: 'En attente de vérification',
  ACCEPTE: 'Accepté',
  A_CORRIGER: 'À corriger / remplacer',
  REFUSE: 'Refusé',
};

export const RELATIONSHIPS = [
  'Responsable (moi-même)',
  'Épouse / Époux',
  'Mère',
  'Père',
  'Frère',
  'Sœur',
  'Fils / Fille',
  'Autre membre de la famille',
] as const;

export const PILGRIMAGE_PERIODS = {
  OUMRAH: [
    'Février 2027 (Omra Confort)',
    'Ramadan 2027 (Spécial Ramadan)',
    'Avril 2027 (Omra Vacances)',
    'Décembre 2027 (Omra Fin d’année)',
  ],
  HADJ: [
    'Hadj 2027 — Contingent encadré (Dhu al-Hijjah 1448)',
    'Hadj 2027 — Formule Confort VIP',
  ],
} as const;

export const PAYMENT_METHODS = [
  'Espèces en agence',
  'Orange Money',
  'Moov Money',
  'Virement bancaire',
  'Chèque certifié',
] as const;

export function parsePriceFcfa(priceLabel: string): number {
  const digits = priceLabel.replace(/[^\d]/g, '');
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.max(0, Math.round(amount)))} FCFA`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isPassportExpired(passportExpiry?: string | null): boolean {
  if (!passportExpiry || !passportExpiry.trim()) return false;
  return passportExpiry.trim() <= getTodayIsoDate();
}

export function isPilgrimInfoComplete(
  pilgrim: {
    firstName?: string | null;
    lastName?: string | null;
    birthDate?: string | null;
    passportExpiry?: string | null;
    isResponsible?: boolean;
  },
  responsiblePhone?: string | null
): boolean {
  if (!pilgrim.firstName?.trim() || !pilgrim.lastName?.trim() || !pilgrim.birthDate?.trim()) {
    return false;
  }
  if (pilgrim.isResponsible && (!responsiblePhone || responsiblePhone.trim().length < 6)) {
    return false;
  }
  if (isPassportExpired(pilgrim.passportExpiry)) {
    return false;
  }
  return true;
}

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Brouillon':
    case 'En cours':
      return 'bg-amber-50 text-amber-900 border-amber-200';
    case 'Confirmée':
    case 'Validée':
    case 'Payée':
    case 'ACCEPTE':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Informations ou documents à compléter':
    case 'A_CORRIGER':
    case 'En attente de paiement':
    case 'Paiement partiel':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'Refusée':
    case 'REFUSE':
      return 'bg-light-error-container text-light-on-error-container border-light-error/30';
    case 'En cours de vérification':
    case 'Vérification conseiller':
      return 'bg-blue-100 text-blue-900 border-blue-200';
    default:
      return 'bg-light-surface-container-low text-light-primary border-light-outline-variant';
  }
}

export interface FullPilgrimDocumentDTO {
  id: number;
  docType: string;
  label: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: string;
  reviewNote: string | null;
  uploadedAt: string;
}

export interface FullPilgrimDTO {
  id: number;
  reference: string;
  firstName: string;
  lastName: string;
  relationship: string;
  isResponsible: boolean;
  gender: string;
  birthDate: string;
  nationality: string;
  passportNumber: string | null;
  passportExpiry: string | null;
  phone: string | null;
  roomPreference: string;
  status: string;
  adminComment: string | null;
  documents: FullPilgrimDocumentDTO[];
}

export interface FullPaymentDTO {
  id: number;
  amount: number;
  method: string;
  reference: string | null;
  note: string | null;
  paidAt: string;
  recordedBy: string | null;
}

export interface NotificationDTO {
  id: number;
  dossierId: number | null;
  recipientType: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type AppointmentStatus = 'PROPOSE' | 'CONFIRME' | 'REPORT_DEMANDE' | 'EFFECTUE';

export interface DossierAppointment {
  date: string;
  time: string;
  status: AppointmentStatus;
  message?: string;
  clientNote?: string;
}

const APPOINTMENT_PREFIX = '__SALAM_RDV__:';

export function serializeAppointmentNote(
  appointment: DossierAppointment,
  plainNote?: string | null
): string {
  return `${APPOINTMENT_PREFIX}${JSON.stringify({
    appointment,
    plainNote: plainNote?.trim() || null,
  })}`;
}

export function parseAppointmentFromAdminNote(adminNote?: string | null): {
  appointment: DossierAppointment | null;
  plainNote: string | null;
} {
  if (!adminNote) return { appointment: null, plainNote: null };
  if (!adminNote.startsWith(APPOINTMENT_PREFIX)) {
    return { appointment: null, plainNote: adminNote };
  }
  try {
    const parsed = JSON.parse(adminNote.slice(APPOINTMENT_PREFIX.length)) as {
      appointment?: DossierAppointment;
      plainNote?: string | null;
    };
    return {
      appointment: parsed.appointment ?? null,
      plainNote: parsed.plainNote ?? null,
    };
  } catch {
    return { appointment: null, plainNote: adminNote };
  }
}

export function formatAppointmentDateFr(dateStr: string): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  PROPOSE: 'RDV envoyé',
  CONFIRME: 'RDV confirmé',
  REPORT_DEMANDE: 'Report demandé',
  EFFECTUE: 'RDV effectué',
};

export interface FullDossierDTO {
  id: number;
  reference: string;
  fullName: string;
  email: string;
  phone: string | null;
  requestType: string;
  destinationAndDates: string;
  status: string;
  pilgrimageType: string | null;
  registrationMode: string | null;
  packageId: string | null;
  packageTitle: string | null;
  periodLabel: string | null;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  adminNote: string | null;
  createdAt: string;
  checklist: { id: string; label: string; completed: boolean }[];
  pilgrims: FullPilgrimDTO[];
  payments: FullPaymentDTO[];
}
