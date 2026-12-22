'use client';

import { useState, type FormEvent } from 'react';
import {
  APPOINTMENT_STATUS_LABELS,
  DOCUMENT_STATUS_LABELS,
  PAYMENT_METHODS,
  PILGRIMAGE_STATUSES,
  formatAppointmentDateFr,
  formatFcfa,
  getStatusBadgeClass,
  parseAppointmentFromAdminNote,
  type DossierAppointment,
  type FullDossierDTO,
  type NotificationDTO,
} from '@/lib/pilgrimage';

interface AdminDossiersManagerProps {
  viewScope?: 'pending' | 'accepted';
  dossiers: FullDossierDTO[];
  notifications: NotificationDTO[];
  onDossierUpdated: (updated: FullDossierDTO) => void;
  onDossierDeleted: (id: number) => void;
  onNotificationsRead: () => void;
  onNotify: (msg: string) => void;
}

type ServiceFilter = 'ALL' | 'HADJ' | 'OUMRAH' | 'FLIGHT' | 'VISA';
type ModeFilter = 'ALL' | 'INDIVIDUELLE' | 'FAMILIALE';

const PAGE_SIZE = 8;

export function AdminDossiersManager({
  viewScope = 'pending',
  dossiers,
  notifications,
  onDossierUpdated,
  onDossierDeleted,
  onNotificationsRead,
  onNotify,
}: AdminDossiersManagerProps) {
  const isAcceptedView = viewScope === 'accepted';

  const isAcceptedStatus = (status: string) =>
    status === 'Validée' ||
    status === 'En attente de paiement' ||
    status === 'Paiement partiel' ||
    status === 'Payée' ||
    status === 'Confirmée';

  // Hide unfinished client drafts from admin view
  const submittedDossiers = dossiers.filter((d) => d.status !== 'Brouillon');
  const scopedDossiers = isAcceptedView
    ? submittedDossiers.filter((d) => isAcceptedStatus(d.status))
    : submittedDossiers.filter((d) => !isAcceptedStatus(d.status));

  // List view filters & pagination
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAlerts, setShowAlerts] = useState(false);

  // Detail view state
  const [detailMode, setDetailMode] = useState<'view' | 'process'>('view');
  const [selectedPilgrimFilter, setSelectedPilgrimFilter] = useState<number | null>(null);
  const [expandedPilgrims, setExpandedPilgrims] = useState<Record<number, boolean>>({});
  const [viewerDocId, setViewerDocId] = useState<number | null>(null);
  const [viewerEditingDecision, setViewerEditingDecision] = useState(false);
  const [docNoteError, setDocNoteError] = useState<Record<number, string>>({});
  const [decidingAction, setDecidingAction] = useState<'ACCEPT' | 'REFUSE' | null>(null);
  const [showPaymentsPanel, setShowPaymentsPanel] = useState(false);

  // Modals for Accepted dossiers (Appointment + Payment)
  const [appointmentDossierId, setAppointmentDossierId] = useState<number | null>(null);
  const [appointmentForm, setAppointmentForm] = useState({
    date: '',
    time: '10:00',
    message: '',
  });
  const [sendingAppointment, setSendingAppointment] = useState(false);
  const [paymentModalDossierId, setPaymentModalDossierId] = useState<number | null>(null);

  // Draft inputs
  const [adminNoteDraft, setAdminNoteDraft] = useState<Record<number, string>>({});
  const [totalAmountDraft, setTotalAmountDraft] = useState<Record<number, string>>({});
  const [pilgrimCommentDraft, setPilgrimCommentDraft] = useState<Record<number, string>>({});
  const [pilgrimStatusDraft, setPilgrimStatusDraft] = useState<Record<number, string>>({});
  const [docNoteDraft, setDocNoteDraft] = useState<Record<number, string>>({});
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    method: PAYMENT_METHODS[0] as string,
    reference: '',
    note: '',
  });

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  const getCategory = (d: FullDossierDTO): 'HADJ' | 'OUMRAH' | 'FLIGHT' | 'VISA' => {
    if (d.pilgrimageType === 'HADJ' || /hadj/i.test(d.requestType)) return 'HADJ';
    if (d.pilgrimageType === 'OUMRAH' || /oumra|omra/i.test(d.requestType)) return 'OUMRAH';
    if (/visa/i.test(d.requestType)) return 'VISA';
    return 'FLIGHT';
  };

  const getStatusGroup = (status: string): 'ACCEPTED' | 'REFUSED' | 'PENDING' => {
    if (isAcceptedStatus(status)) return 'ACCEPTED';
    if (status === 'Refusée') return 'REFUSED';
    return 'PENDING';
  };

  // KPI counters
  const totalCount = scopedDossiers.length;
  const pendingCount = scopedDossiers.filter((d) => getStatusGroup(d.status) === 'PENDING').length;
  const acceptedCount = submittedDossiers.filter((d) => isAcceptedStatus(d.status)).length;
  const refusedCount = scopedDossiers.filter((d) => getStatusGroup(d.status) === 'REFUSED').length;

  // Accepted view payment KPIs
  const unpaidAcceptedCount = scopedDossiers.filter(
    (d) => d.totalAmount > 0 && d.paidAmount === 0
  ).length;
  const partialAcceptedCount = scopedDossiers.filter(
    (d) => d.paidAmount > 0 && d.remainingAmount > 0
  ).length;
  const paidAcceptedCount = scopedDossiers.filter(
    (d) => d.totalAmount > 0 && d.remainingAmount === 0
  ).length;

  const filtered = scopedDossiers.filter((d) => {
    if (serviceFilter !== 'ALL' && getCategory(d) !== serviceFilter) return false;
    if (statusFilter === '__PENDING__' && getStatusGroup(d.status) !== 'PENDING') return false;
    if (statusFilter === '__REFUSED__' && getStatusGroup(d.status) !== 'REFUSED') return false;
    if (statusFilter === '__UNPAID__' && !(d.totalAmount > 0 && d.paidAmount === 0)) return false;
    if (statusFilter === '__PARTIAL__' && !(d.paidAmount > 0 && d.remainingAmount > 0)) return false;
    if (statusFilter === '__PAID__' && !(d.totalAmount > 0 && d.remainingAmount === 0)) return false;
    if (
      statusFilter !== 'ALL' &&
      !statusFilter.startsWith('__') &&
      d.status !== statusFilter
    ) {
      return false;
    }
    if (modeFilter !== 'ALL') {
      const mode = d.registrationMode === 'FAMILIALE' || d.pilgrims.length > 1 ? 'FAMILIALE' : 'INDIVIDUELLE';
      if (mode !== modeFilter) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay = `${d.reference} ${d.fullName} ${d.email} ${d.requestType} ${d.periodLabel ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  const selected =
    selectedId !== null ? (submittedDossiers.find((d) => d.id === selectedId) ?? null) : null;

  const openDossier = (dossier: FullDossierDTO, mode: 'view' | 'process') => {
    setSelectedId(dossier.id);
    setDetailMode(mode);
    setSelectedPilgrimFilter(null);
    setViewerDocId(null);
    setViewerEditingDecision(false);
    setShowPaymentsPanel(false);
    setExpandedPilgrims({});
  };

  const getInitials = (name: string) => {
    const parts = (name || 'CL').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0] || 'CL').slice(0, 2).toUpperCase();
  };

  const getAgeLabel = (birthDate?: string | null) => {
    if (!birthDate) return null;
    const d = new Date(birthDate);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    return age > 0 && age < 120 ? `${age} ans` : null;
  };

  const togglePilgrim = (pilgrimId: number) => {
    setExpandedPilgrims((prev) => ({ ...prev, [pilgrimId]: !prev[pilgrimId] }));
  };

  const handleMarkNotifsRead = async () => {
    await fetch('/api/admin/notifications', { method: 'POST' });
    onNotificationsRead();
    setShowAlerts(false);
  };

  const handleUpdateDossier = async (
    dossier: FullDossierDTO,
    patch: { status?: string; totalAmount?: number; adminNote?: string | null }
  ) => {
    const res = await fetch(`/api/admin/dossiers/${dossier.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
    if (res.ok && data.dossier) {
      onDossierUpdated(data.dossier);
      onNotify(`Demande ${dossier.reference} mise à jour (client notifié).`);
    } else {
      onNotify(data.error || 'Erreur lors de la mise à jour.');
    }
  };

  const handleFinalDossierDecision = async (
    dossier: FullDossierDTO,
    action: 'ACCEPT' | 'REFUSE'
  ) => {
    setDecidingAction(action);
    try {
      const targetStatus = action === 'ACCEPT' ? 'Validée' : 'Refusée';
      const [res] = await Promise.all([
        fetch(`/api/admin/dossiers/${dossier.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: targetStatus }),
        }),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
      const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
      if (res.ok && data.dossier) {
        onDossierUpdated(data.dossier);
        setSelectedId(null);
        onNotify(
          action === 'ACCEPT'
            ? `Demande ${dossier.reference} acceptée avec succès (client notifié).`
            : `Demande ${dossier.reference} refusée (client notifié).`
        );
      } else {
        onNotify(data.error || 'Erreur lors de la mise à jour.');
      }
    } finally {
      setDecidingAction(null);
    }
  };

  const handleDeleteDossier = async (dossier: FullDossierDTO) => {
    if (!window.confirm(`Supprimer définitivement la demande ${dossier.reference} (${dossier.fullName}) ?`)) {
      return;
    }
    const res = await fetch(`/api/admin/dossiers/${dossier.id}`, { method: 'DELETE' });
    if (res.ok) {
      onDossierDeleted(dossier.id);
      if (selectedId === dossier.id) setSelectedId(null);
      onNotify('Dossier supprimé.');
    }
  };

  const handleUpdatePilgrim = async (pilgrimId: number, status: string, adminComment: string) => {
    const res = await fetch(`/api/admin/pilgrims/${pilgrimId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminComment }),
    });
    const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
    if (res.ok && data.dossier) {
      onDossierUpdated(data.dossier);
      onNotify('Dossier pèlerin mis à jour (client notifié).');
    } else {
      onNotify(data.error || 'Erreur lors de la mise à jour du pèlerin.');
    }
  };

  const handleReviewDocument = async (
    docId: number,
    status: 'ACCEPTE' | 'A_CORRIGER' | 'REFUSE',
    reviewNote: string
  ) => {
    const res = await fetch(`/api/admin/documents/${docId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewNote }),
    });
    const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
    if (res.ok && data.dossier) {
      onDossierUpdated(data.dossier);
      onNotify(`Document marqué « ${DOCUMENT_STATUS_LABELS[status]} » (client notifié).`);
    } else {
      onNotify(data.error || 'Erreur lors de la vérification du document.');
    }
  };

  const handleSendAppointment = async (
    e: FormEvent,
    dossier: FullDossierDTO,
    markCompleted = false
  ) => {
    e.preventDefault();
    if (!appointmentForm.date || !appointmentForm.time) return;
    setSendingAppointment(true);
    try {
      const res = await fetch(`/api/admin/dossiers/${dossier.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment: {
            date: appointmentForm.date,
            time: appointmentForm.time,
            message: appointmentForm.message.trim(),
            status: markCompleted ? 'EFFECTUE' : 'PROPOSE',
          },
        }),
      });
      const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
      if (res.ok && data.dossier) {
        onDossierUpdated(data.dossier);
        setAppointmentDossierId(null);
        setAppointmentForm({ date: '', time: '10:00', message: '' });
        onNotify(
          markCompleted
            ? `Rendez-vous de ${dossier.fullName} marqué comme effectué.`
            : `Rendez-vous envoyé à ${dossier.fullName} (client notifié).`
        );
      } else {
        onNotify(data.error || "Impossible d'enregistrer le rendez-vous.");
      }
    } finally {
      setSendingAppointment(false);
    }
  };

  const openAppointmentModal = (dossier: FullDossierDTO, existingAppt: DossierAppointment | null) => {
    setAppointmentDossierId(dossier.id);
    setAppointmentForm({
      date: existingAppt?.date || '',
      time: existingAppt?.time || '10:00',
      message: existingAppt?.message || '',
    });
  };

  const handleRecordPayment = async (e: FormEvent, dossierId: number) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/dossiers/${dossierId}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        reference: paymentForm.reference,
        note: paymentForm.note,
      }),
    });
    const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
    if (res.ok && data.dossier) {
      onDossierUpdated(data.dossier);
      setPaymentForm({
        amount: '',
        method: PAYMENT_METHODS[0],
        reference: '',
        note: '',
      });
      onNotify('Paiement enregistré et solde recalculé (client notifié).');
    } else {
      onNotify(data.error || 'Impossible d’enregistrer le paiement.');
    }
  };

  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  // ==================== VIEW 2: FOCUSED SINGLE DOSSIER INSPECTOR ====================
  if (selected) {
    const isReadOnly = detailMode === 'view';
    const cat = getCategory(selected);
    const serviceBadge =
      cat === 'HADJ'
        ? { label: 'Hadj', icon: '/images/icon-hadj.png' }
        : cat === 'OUMRAH'
          ? { label: 'Oumrah', icon: '/images/icon-oumrah.png' }
          : cat === 'VISA'
            ? { label: 'Visa', icon: '/images/icon-visa.png' }
            : { label: "Billet d'avion", icon: '/images/icon-billet.png' };

    const selectedPilgrimObj =
      selectedPilgrimFilter !== null
        ? (selected.pilgrims.find((p) => p.id === selectedPilgrimFilter) ?? null)
        : null;

    const visibleDocuments = selectedPilgrimObj
      ? selectedPilgrimObj.documents.map((doc) => ({
          ...doc,
          pilgrimId: selectedPilgrimObj.id,
          pilgrimName: `${selectedPilgrimObj.firstName} ${selectedPilgrimObj.lastName}`.trim(),
          isResponsible: selectedPilgrimObj.isResponsible,
        }))
      : [];

    const activeViewerDoc =
      viewerDocId !== null
        ? (visibleDocuments.find((d) => d.id === viewerDocId) ?? null)
        : null;

    const allDossierDocs = selected.pilgrims.flatMap((p) => p.documents);
    const acceptedDocsCount = allDossierDocs.filter((d) => d.status === 'ACCEPTE').length;
    const canAcceptDossier =
      selected.pilgrims.length === 0 ||
      (selected.pilgrims.every((p) => p.documents.length > 0) &&
        allDossierDocs.length > 0 &&
        acceptedDocsCount === allDossierDocs.length);

    const statusGroup = getStatusGroup(selected.status);

    return (
      <div className="space-y-4">
        {/* Back Button + Mode Indicator Outside the Card */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-primary text-white font-label text-xs hover:bg-light-primary-container transition-colors shadow-xs"
          >
            <span
              className="material-symbols-outlined leading-none"
              style={{ fontSize: '16px' }}
            >
              arrow_back
            </span>
            <span>Retour aux demandes</span>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label border ${
                isReadOnly
                  ? 'bg-slate-100 text-slate-700 border-slate-300'
                  : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}
            >
              <span
                className="material-symbols-outlined leading-none"
                style={{ fontSize: '15px' }}
              >
                {isReadOnly ? 'visibility' : 'edit_square'}
              </span>
              <span>{isReadOnly ? 'Mode consultation (lecture seule)' : 'Mode traitement'}</span>
            </span>

            {isReadOnly ? (
              <button
                type="button"
                onClick={() => setDetailMode('process')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-label hover:bg-blue-700 transition-colors"
              >
                <span>Traiter ce dossier</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDetailMode('view')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-light-outline-variant bg-white text-light-primary text-xs font-label hover:bg-light-surface-container-low transition-colors"
              >
                <span>Lecture seule</span>
              </button>
            )}
          </div>
        </div>

        {/* 1. Soft Tinted Banner: "Demande de <Responsable>" */}
        <div className="rounded-xl bg-[#EEF4FF] border border-blue-100 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-light-primary text-white flex items-center justify-center shrink-0 shadow-sm">
              <span
                className="material-symbols-outlined leading-none"
                style={{ fontSize: '24px' }}
              >
                assignment_turned_in
              </span>
            </div>
            <div>
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-light-primary leading-tight">
                Demande de {selected.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-light-on-surface-variant">
                Réf. <span className="font-mono font-semibold">{selected.reference}</span> ·{' '}
                {isReadOnly
                  ? 'Consultez les informations et pièces du dossier'
                  : 'Vérifiez les informations et prenez une décision'}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-blue-100 text-xs font-label text-light-primary shadow-xs">
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '16px' }}>
              calendar_today
            </span>
            <span>Demande du : {selected.createdAt}</span>
          </span>
        </div>

        {/* 2. Row 1: Informations du Responsable + Détails du Voyage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Informations du Responsable */}
          <section className="bg-white rounded-xl border border-light-outline-variant p-5 shadow-xs flex flex-col">
            <div className="flex items-center gap-2 pb-3 border-b border-light-outline-variant/60">
              <span
                className="material-symbols-outlined text-light-primary leading-none"
                style={{ fontSize: '20px' }}
              >
                groups
              </span>
              <h2 className="font-title text-base text-light-primary">
                Informations du Responsable
              </h2>
            </div>

            <div className="flex-1 flex items-center justify-center gap-8 sm:gap-12 py-4 px-2">
              <div className="w-24 h-24 rounded-full bg-light-primary/10 text-light-primary font-headline text-3xl font-bold flex items-center justify-center shrink-0 border border-light-primary/15 tracking-wide">
                {getInitials(selected.fullName)}
              </div>
              <div className="min-w-0 space-y-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <p className="font-title text-lg sm:text-xl text-light-primary leading-tight">
                    {selected.fullName}
                  </p>
                  <span className="px-3 py-0.5 rounded-full bg-blue-600 text-white font-label text-xs">
                    Responsable
                  </span>
                </div>
                <div className="space-y-1.5 text-sm text-light-on-surface-variant">
                  <p className="flex items-center gap-2.5">
                    <span
                      className="material-symbols-outlined text-light-primary leading-none"
                      style={{ fontSize: '18px' }}
                    >
                      call
                    </span>
                    <span>{selected.phone || 'Téléphone non renseigné'}</span>
                  </p>
                  <p className="flex items-center gap-2.5 truncate">
                    <span
                      className="material-symbols-outlined text-light-primary leading-none"
                      style={{ fontSize: '18px' }}
                    >
                      mail
                    </span>
                    <span className="truncate">{selected.email}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <span
                      className="material-symbols-outlined text-light-primary leading-none"
                      style={{ fontSize: '18px' }}
                    >
                      location_on
                    </span>
                    <span>Bamako, Mali</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right: Détails du Voyage */}
          <section className="bg-white rounded-xl border border-light-outline-variant p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant/60">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-light-primary leading-none"
                  style={{ fontSize: '20px' }}
                >
                  flight_takeoff
                </span>
                <h2 className="font-title text-base text-light-primary">Détails du Voyage</h2>
              </div>
              {selected.totalAmount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPaymentsPanel((prev) => !prev)}
                  className="text-xs font-label text-light-secondary hover:underline"
                >
                  {showPaymentsPanel ? 'Masquer paiements' : 'Suivi paiements & note →'}
                </button>
              )}
            </div>

            <div className="divide-y divide-light-outline-variant/50 text-xs sm:text-sm">
              <div className="py-2 flex items-center justify-between gap-3">
                <span className="text-light-on-surface-variant">Type de service :</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary text-white font-label text-xs">
                  <img
                    src={serviceBadge.icon}
                    alt={serviceBadge.label}
                    className="w-4 h-4 object-contain"
                  />
                  <span>{serviceBadge.label}</span>
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-3">
                <span className="text-light-on-surface-variant">Nombre de pèlerins :</span>
                <span className="inline-flex items-center gap-1.5 font-title text-light-primary">
                  <span
                    className="material-symbols-outlined text-light-primary leading-none"
                    style={{ fontSize: '17px' }}
                  >
                    groups
                  </span>
                  <span>
                    {selected.pilgrims.length > 0
                      ? `${selected.pilgrims.length} personne${selected.pilgrims.length > 1 ? 's' : ''}`
                      : 'Devis simple'}
                  </span>
                </span>
              </div>

              <div className="py-2 flex items-center justify-between gap-3">
                <span className="text-light-on-surface-variant">Période / Programme :</span>
                <span className="inline-flex items-center gap-1.5 font-title text-light-primary text-right">
                  <span
                    className="material-symbols-outlined text-light-primary leading-none"
                    style={{ fontSize: '16px' }}
                  >
                    calendar_month
                  </span>
                  <span>{selected.periodLabel || selected.destinationAndDates}</span>
                </span>
              </div>

              {selected.totalAmount > 0 && (
                <div className="py-2 flex items-center justify-between gap-3">
                  <span className="text-light-on-surface-variant">Paiement :</span>
                  <span className="font-mono text-xs sm:text-sm">
                    <strong className="text-emerald-700">{formatFcfa(selected.paidAmount)}</strong>
                    <span className="text-light-on-surface-variant">
                      {' '}
                      / {formatFcfa(selected.totalAmount)}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 3. Row 2: Liste des Pèlerins (Left) + Documents Fournis (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Liste des Pèlerins */}
          <section className="lg:col-span-7 bg-white rounded-xl border border-light-outline-variant p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant/60">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-light-primary leading-none"
                  style={{ fontSize: '20px' }}
                >
                  groups
                </span>
                <h2 className="font-title text-base text-light-primary">
                  Liste des Pèlerins ({selected.pilgrims.length})
                </h2>
              </div>
              <span className="text-[11px] text-light-on-surface-variant">
                Cliquez pour voir les documents
              </span>
            </div>

            {selected.pilgrims.length === 0 ? (
              <p className="text-sm text-light-on-surface-variant py-4 text-center italic">
                Demande de devis simple (aucun pèlerin individuel rattaché).
              </p>
            ) : (
              <div className="divide-y divide-light-outline-variant/60">
                {selected.pilgrims.map((pilgrim) => {
                  const fullName = `${pilgrim.firstName} ${pilgrim.lastName}`.trim();
                  const age = getAgeLabel(pilgrim.birthDate);
                  const hasPassport = pilgrim.documents.some((d) => d.docType === 'PASSPORT');
                  const hasPhoto = pilgrim.documents.some((d) => d.docType === 'PHOTO');
                  const isSelectedPilgrim = selectedPilgrimFilter === pilgrim.id;

                  return (
                    <div key={pilgrim.id} className="py-2.5 first:pt-1 last:pb-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPilgrimFilter(isSelectedPilgrim ? null : pilgrim.id);
                          setViewerDocId(null);
                          setViewerEditingDecision(false);
                        }}
                        className={`w-full flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-lg text-left transition-all ${
                          isSelectedPilgrim
                            ? 'bg-[#EEF4FF] border border-blue-200'
                            : 'border border-transparent hover:bg-light-surface-container-low/70'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full font-label text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                              isSelectedPilgrim
                                ? 'bg-light-primary text-white'
                                : 'bg-light-primary/10 text-light-primary'
                            }`}
                          >
                            {getInitials(fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-title text-sm text-light-primary leading-tight truncate">
                              {fullName}
                            </p>
                            <p className="text-xs text-light-on-surface-variant mt-0.5">
                              {age ? `${age} · ` : ''}
                              {pilgrim.gender === 'F' ? 'Femme' : 'Homme'}
                              {pilgrim.passportNumber ? ` · ${pilgrim.passportNumber}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-5 shrink-0">
                          <div className="flex flex-col gap-0.5 text-[11px] text-light-on-surface-variant">
                            <span className="inline-flex items-center gap-1">
                              <span
                                className={`material-symbols-outlined leading-none ${
                                  hasPassport ? 'text-emerald-600' : 'text-amber-600'
                                }`}
                                style={{ fontSize: '14px' }}
                              >
                                {hasPassport ? 'check_circle' : 'schedule'}
                              </span>
                              <span>Passeport</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span
                                className={`material-symbols-outlined leading-none ${
                                  hasPhoto ? 'text-emerald-600' : 'text-amber-600'
                                }`}
                                style={{ fontSize: '14px' }}
                              >
                                {hasPhoto ? 'check_circle' : 'schedule'}
                              </span>
                              <span>Photo récente</span>
                            </span>
                          </div>

                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                              isSelectedPilgrim
                                ? 'bg-light-primary text-white'
                                : 'bg-light-surface-container-low text-light-primary'
                            }`}
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '18px' }}
                            >
                              arrow_forward
                            </span>
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right: Documents Fournis */}
          <section className="lg:col-span-5 bg-white rounded-xl border border-light-outline-variant p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant/60">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="material-symbols-outlined text-light-primary leading-none shrink-0"
                  style={{ fontSize: '20px' }}
                >
                  attach_file
                </span>
                <h2 className="font-title text-base text-light-primary truncate">
                  {selectedPilgrimObj
                    ? `Documents — ${selectedPilgrimObj.firstName} ${selectedPilgrimObj.lastName}`
                    : 'Documents Fournis'}
                </h2>
              </div>
              {selectedPilgrimObj && (
                <span className="px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-mono text-xs font-bold shrink-0">
                  {visibleDocuments.length}
                </span>
              )}
            </div>

            {!selectedPilgrimObj ? (
              <div className="py-10 px-4 text-center space-y-2">
                <span
                  className="material-symbols-outlined text-light-primary/35 leading-none"
                  style={{ fontSize: '38px' }}
                >
                  touch_app
                </span>
                <p className="text-xs sm:text-sm text-light-on-surface-variant">
                  Cliquez sur un participant à gauche pour consulter ses documents.
                </p>
              </div>
            ) : visibleDocuments.length === 0 ? (
              <p className="text-xs text-light-on-surface-variant py-8 text-center italic">
                Aucun document fourni pour ce participant.
              </p>
            ) : (
              <div className="divide-y divide-light-outline-variant/60">
                {visibleDocuments.map((doc) => {
                  const isPdf =
                    doc.mimeType?.includes('pdf') || doc.fileName.toLowerCase().endsWith('.pdf');

                  return (
                    <div key={doc.id} className="py-2.5 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isPdf
                                ? 'bg-red-50 text-red-600'
                                : 'bg-blue-50 text-blue-600'
                            }`}
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '19px' }}
                            >
                              {isPdf ? 'picture_as_pdf' : 'image'}
                            </span>
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-title text-light-primary truncate">
                              {doc.label}
                            </p>
                            <p className="text-[11px] text-light-on-surface-variant truncate">
                              {doc.pilgrimName} ·{' '}
                              <span
                                className={
                                  doc.status === 'ACCEPTE'
                                    ? 'text-emerald-700 font-label'
                                    : doc.status === 'REFUSE' || doc.status === 'A_CORRIGER'
                                      ? 'text-light-secondary font-label'
                                      : ''
                                }
                              >
                                {DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status}
                              </span>
                            </p>
                            {doc.reviewNote &&
                              (doc.status === 'A_CORRIGER' || doc.status === 'REFUSE') && (
                                <p className="text-[11px] text-amber-900 mt-0.5 truncate">
                                  Motif : {doc.reviewNote}
                                </p>
                              )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {doc.status !== 'EN_ATTENTE' && (
                            <span
                              title={DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status}
                              className={`w-7 h-7 rounded-full border flex items-center justify-center ${
                                doc.status === 'ACCEPTE'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : doc.status === 'A_CORRIGER'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-red-50 text-red-600 border-red-200'
                              }`}
                            >
                              <span
                                className="material-symbols-outlined leading-none"
                                style={{ fontSize: '17px' }}
                              >
                                {doc.status === 'ACCEPTE'
                                  ? 'check_circle'
                                  : doc.status === 'A_CORRIGER'
                                    ? 'warning'
                                    : 'cancel'}
                              </span>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setViewerDocId(doc.id);
                              setViewerEditingDecision(doc.status === 'EN_ATTENTE');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50/50 text-light-primary text-xs font-label hover:bg-blue-100 transition-colors"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '15px' }}
                            >
                              visibility
                            </span>
                            <span>Voir</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Optional Collapsible Payments & Advisor Note Panel */}
        {showPaymentsPanel && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-7 bg-white rounded-xl border border-light-outline-variant p-5 space-y-4">
              <h3 className="font-title text-sm text-light-primary">Suivi des paiements</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                  <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                    Total
                  </span>
                  {isReadOnly ? (
                    <p className="font-mono text-sm font-bold text-light-primary mt-1">
                      {formatFcfa(selected.totalAmount)}
                    </p>
                  ) : (
                    <div className="flex gap-1.5 mt-1">
                      <input
                        type="number"
                        min={0}
                        value={totalAmountDraft[selected.id] ?? String(selected.totalAmount || 0)}
                        onChange={(e) =>
                          setTotalAmountDraft((prev) => ({
                            ...prev,
                            [selected.id]: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-light-outline-variant bg-white px-2 py-1 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateDossier(selected, {
                            totalAmount: Number(
                              totalAmountDraft[selected.id] ?? selected.totalAmount
                            ),
                          })
                        }
                        className="px-2 py-1 rounded bg-light-primary text-white text-[11px] font-label"
                      >
                        OK
                      </button>
                    </div>
                  )}
                </div>
                <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                  <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                    Payé
                  </span>
                  <p className="font-mono text-sm font-bold text-emerald-700 mt-1">
                    {formatFcfa(selected.paidAmount)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                  <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                    Reste à payer
                  </span>
                  <p className="font-mono text-sm font-bold text-light-secondary mt-1">
                    {formatFcfa(selected.remainingAmount)}
                  </p>
                </div>
              </div>

              {!isReadOnly && (
                <form
                  onSubmit={(e) => handleRecordPayment(e, selected.id)}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    required
                    type="number"
                    min={1000}
                    placeholder="Montant FCFA"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="rounded-lg border border-light-outline-variant px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={paymentForm.method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                    className="rounded-lg border border-light-outline-variant px-2.5 py-1.5 text-xs"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Réf. reçu"
                    value={paymentForm.reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                    className="rounded-lg border border-light-outline-variant px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-label hover:bg-emerald-800"
                  >
                    + Encaisser
                  </button>
                </form>
              )}

              {selected.payments.length > 0 && (
                <div className="space-y-1">
                  {selected.payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="text-xs flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-low px-3 py-2 rounded"
                    >
                      <span>
                        <strong className="font-mono text-emerald-700">
                          +{formatFcfa(pay.amount)}
                        </strong>{' '}
                        · {pay.method}
                        {pay.reference ? ` (${pay.reference})` : ''}
                      </span>
                      <span className="text-light-on-surface-variant">
                        {new Date(pay.paidAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-white rounded-xl border border-light-outline-variant p-5 space-y-3">
              <h3 className="font-title text-sm text-light-primary">Message au client</h3>
              {(() => {
                const parsedNote = parseAppointmentFromAdminNote(selected.adminNote).plainNote;
                return isReadOnly ? (
                  <p className="text-xs text-light-on-surface-variant">
                    {parsedNote || 'Aucun message envoyé.'}
                  </p>
                ) : (
                  <>
                    <textarea
                      rows={3}
                      value={adminNoteDraft[selected.id] ?? parsedNote ?? ''}
                      onChange={(e) =>
                        setAdminNoteDraft((prev) => ({
                          ...prev,
                          [selected.id]: e.target.value,
                        }))
                      }
                      placeholder="Message visible par le client dans Mon espace..."
                      className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 px-3 py-2 text-xs focus:bg-white focus:border-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateDossier(selected, {
                          adminNote: adminNoteDraft[selected.id] ?? parsedNote ?? '',
                        })
                      }
                      className="px-4 py-1.5 rounded-full bg-light-primary text-white text-xs font-label hover:bg-light-primary-container"
                    >
                      Envoyer au client
                    </button>
                  </>
                );
              })()}
            </section>
          </div>
        )}

        {/* 4. Bottom Action Bar: Statut Actuel + Accepter / Refuser */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 rounded-xl bg-[#EEF4FF] border border-blue-100 p-4 flex items-start gap-3">
            <span
              className="material-symbols-outlined text-light-primary leading-none mt-0.5"
              style={{ fontSize: '24px' }}
            >
              info
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-title text-sm text-light-primary">Statut Actuel :</span>
                <span
                  className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-label border ${getStatusBadgeClass(
                    selected.status
                  )}`}
                >
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '14px' }}
                  >
                    {statusGroup === 'ACCEPTED'
                      ? 'check_circle'
                      : statusGroup === 'REFUSED'
                        ? 'cancel'
                        : 'schedule'}
                  </span>
                  <span>{selected.status}</span>
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant">
                {isReadOnly
                  ? 'Mode consultation actif : passez en mode traitement pour valider ou refuser cette demande.'
                  : !canAcceptDossier
                    ? `Tous les documents de chaque participant doivent être acceptés avant de valider la demande (${acceptedDocsCount}/${allDossierDocs.length} accepté${acceptedDocsCount > 1 ? 's' : ''}).`
                    : 'Tous les dossiers sont validés : vous pouvez accepter ou refuser cette demande.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-wrap items-center justify-end gap-2.5">
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  disabled={!canAcceptDossier || decidingAction !== null}
                  title={
                    !canAcceptDossier
                      ? 'Tous les documents de chaque participant doivent être acceptés au préalable.'
                      : 'Accepter la demande'
                  }
                  onClick={() => handleFinalDossierDecision(selected, 'ACCEPT')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-emerald-600 text-white font-label text-xs hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-slate-200 disabled:cursor-not-allowed transition-colors shadow-xs"
                >
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '18px' }}
                  >
                    check_circle
                  </span>
                  <span>
                    {decidingAction === 'ACCEPT' ? 'Validation...' : 'Accepter la demande'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={decidingAction !== null}
                  onClick={() => handleFinalDossierDecision(selected, 'REFUSE')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-red-600 text-white font-label text-xs hover:bg-red-700 disabled:opacity-50 transition-colors shadow-xs"
                >
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '18px' }}
                  >
                    close
                  </span>
                  <span>
                    {decidingAction === 'REFUSE' ? 'Traitement...' : 'Refuser la demande'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* ==================== DECISION LOADING OVERLAY ==================== */}
        {decidingAction && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
            role="status"
            aria-live="polite"
          >
            <div className="bg-white rounded-2xl border border-light-outline-variant shadow-2xl px-8 py-7 text-center space-y-3 max-w-sm w-full">
              <div
                className={`mx-auto w-12 h-12 rounded-full border-4 animate-spin ${
                  decidingAction === 'ACCEPT'
                    ? 'border-emerald-200 border-t-emerald-600'
                    : 'border-red-200 border-t-red-600'
                }`}
              />
              <p className="font-headline text-lg font-bold text-light-primary">
                {decidingAction === 'ACCEPT'
                  ? 'Validation de la demande...'
                  : 'Enregistrement du refus...'}
              </p>
              <p className="text-xs text-light-on-surface-variant">
                Mise à jour du dossier et notification du client en cours.
              </p>
            </div>
          </div>
        )}

        {/* ==================== DOCUMENT VIEWER & REVIEW MODAL ==================== */}
        {activeViewerDoc && (() => {
          const isPdf =
            activeViewerDoc.mimeType?.includes('pdf') ||
            activeViewerDoc.fileName.toLowerCase().endsWith('.pdf');
          const showReviewForm =
            !isReadOnly && (viewerEditingDecision || activeViewerDoc.status === 'EN_ATTENTE');

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-3 sm:p-5"
              role="dialog"
              aria-modal="true"
              aria-label={activeViewerDoc.label}
              onClick={() => setViewerDocId(null)}
            >
              <div
                className="w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl border border-light-outline-variant shadow-2xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="px-5 py-3.5 border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3 bg-[#EEF4FF]/60">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isPdf ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '20px' }}
                      >
                        {isPdf ? 'picture_as_pdf' : 'image'}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-title text-sm sm:text-base text-light-primary truncate">
                        {activeViewerDoc.label}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant truncate">
                        {activeViewerDoc.pilgrimName} ·{' '}
                        <span className="font-mono">{activeViewerDoc.fileName}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-label border ${getStatusBadgeClass(
                        activeViewerDoc.status
                      )}`}
                    >
                      {DOCUMENT_STATUS_LABELS[activeViewerDoc.status] ?? activeViewerDoc.status}
                    </span>
                    <a
                      href={`/api/documents/${activeViewerDoc.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-light-outline-variant bg-white text-light-primary text-xs font-label hover:bg-light-surface-container-low"
                      title="Ouvrir dans un nouvel onglet"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '15px' }}
                      >
                        open_in_new
                      </span>
                      <span className="hidden sm:inline">Plein écran</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setViewerDocId(null)}
                      aria-label="Fermer"
                      className="w-8 h-8 rounded-full border border-light-outline-variant bg-white text-light-primary hover:bg-light-surface-container-low flex items-center justify-center"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '18px' }}
                      >
                        close
                      </span>
                    </button>
                  </div>
                </div>

                {/* Modal Document Preview */}
                <div className="flex-1 min-h-[340px] max-h-[60vh] bg-slate-100 overflow-auto flex items-center justify-center p-3">
                  {isPdf ? (
                    <iframe
                      src={`/api/documents/${activeViewerDoc.id}`}
                      title={activeViewerDoc.label}
                      className="w-full h-[55vh] rounded-lg border border-light-outline-variant bg-white"
                    />
                  ) : (
                    <img
                      src={`/api/documents/${activeViewerDoc.id}`}
                      alt={activeViewerDoc.label}
                      className="max-w-full max-h-[55vh] object-contain rounded-lg shadow-sm bg-white"
                    />
                  )}
                </div>

                {/* Modal Footer Actions */}
                <div className="px-5 py-4 border-t border-light-outline-variant bg-white space-y-2.5">
                  {isReadOnly ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-light-on-surface-variant">
                        {activeViewerDoc.reviewNote ? (
                          <span>
                            <strong className="text-light-primary">Motif enregistré :</strong>{' '}
                            {activeViewerDoc.reviewNote}
                          </span>
                        ) : (
                          <span>Mode consultation (lecture seule).</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewerDocId(null)}
                        className="px-5 py-2 rounded-full bg-light-primary text-white text-xs font-label hover:bg-light-primary-container"
                      >
                        Fermer
                      </button>
                    </div>
                  ) : showReviewForm ? (
                    <div className="space-y-2">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-label text-light-on-surface-variant">
                          Commentaire / Motif (obligatoire en cas de refus)
                        </span>
                        <textarea
                          rows={3}
                          placeholder="Expliquez la raison du refus au client (ex. document flou, page coupée, passeport illisible...)"
                          value={docNoteDraft[activeViewerDoc.id] ?? activeViewerDoc.reviewNote ?? ''}
                          onChange={(e) => {
                            setDocNoteDraft((prev) => ({
                              ...prev,
                              [activeViewerDoc.id]: e.target.value,
                            }));
                            if (docNoteError[activeViewerDoc.id]) {
                              setDocNoteError((prev) => {
                                const next = { ...prev };
                                delete next[activeViewerDoc.id];
                                return next;
                              });
                            }
                          }}
                          className={`w-full rounded-lg border bg-light-surface-container-low/50 px-3 py-2 text-xs resize-none focus:bg-white focus:outline-none ${
                            docNoteError[activeViewerDoc.id]
                              ? 'border-red-500 focus:border-red-600'
                              : 'border-light-outline-variant focus:border-light-primary'
                          }`}
                        />
                      </label>
                      {docNoteError[activeViewerDoc.id] && (
                        <p className="text-xs font-label text-red-600">
                          {docNoteError[activeViewerDoc.id]}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setViewerDocId(null)}
                          className="px-4 py-2 rounded-lg border border-light-outline-variant text-xs font-label text-light-on-surface hover:bg-light-surface-container-low"
                        >
                          Fermer
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDocNoteError((prev) => {
                                const next = { ...prev };
                                delete next[activeViewerDoc.id];
                                return next;
                              });
                              handleReviewDocument(activeViewerDoc.id, 'ACCEPTE', '');
                              setViewerEditingDecision(false);
                              setViewerDocId(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-label hover:bg-emerald-700"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '16px' }}
                            >
                              check_circle
                            </span>
                            <span>Accepter</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const motif = (
                                docNoteDraft[activeViewerDoc.id] ??
                                activeViewerDoc.reviewNote ??
                                ''
                              ).trim();
                              if (!motif) {
                                setDocNoteError((prev) => ({
                                  ...prev,
                                  [activeViewerDoc.id]:
                                    'Veuillez saisir un motif avant de refuser ce document.',
                                }));
                                return;
                              }
                              handleReviewDocument(activeViewerDoc.id, 'REFUSE', motif);
                              setViewerEditingDecision(false);
                              setViewerDocId(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-label hover:bg-red-700"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '16px' }}
                            >
                              cancel
                            </span>
                            <span>Refuser</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label border ${getStatusBadgeClass(
                            activeViewerDoc.status
                          )}`}
                        >
                          {DOCUMENT_STATUS_LABELS[activeViewerDoc.status] ?? activeViewerDoc.status}
                        </span>
                        {activeViewerDoc.reviewNote && (
                          <span className="text-amber-900">
                            Motif : {activeViewerDoc.reviewNote}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setViewerEditingDecision(true)}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-light-primary/30 text-light-primary text-xs font-label hover:bg-light-primary/5"
                        >
                          <span
                            className="material-symbols-outlined leading-none"
                            style={{ fontSize: '15px' }}
                          >
                            edit
                          </span>
                          <span>Modifier la décision</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewerDocId(null)}
                          className="px-4 py-2 rounded-lg bg-light-primary text-white text-xs font-label hover:bg-light-primary-container"
                        >
                          Fermer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // ==================== VIEW 1: GESTION DES DEMANDES (BANNER + 4 KPIs + FILTER BAR + TABLE) ====================
  return (
    <div className="space-y-5">
      {/* 1. Soft Tinted Header Banner */}
      <div className="rounded-xl bg-[#EEF4FF] border border-blue-100 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-light-primary text-white flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '24px' }}>
              {isAcceptedView ? 'task_alt' : 'assignment'}
            </span>
          </div>
          <div>
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-light-primary leading-tight">
              {isAcceptedView ? 'Demandes Acceptées' : 'Gestion des Demandes'}
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant">
              {isAcceptedView
                ? "Suivez les dossiers validés, proposez un rendez-vous à l'agence et gérez les paiements"
                : "Consultez et traitez les demandes en attente (Hadj, Oumrah, Billets et Visas)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {unreadNotifs.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAlerts((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-secondary/10 border border-light-secondary/25 text-light-secondary font-label text-xs hover:bg-light-secondary hover:text-white transition-colors"
            >
              <span
                className="material-symbols-outlined leading-none"
                style={{ fontSize: '16px' }}
              >
                notifications_active
              </span>
              <span>{unreadNotifs.length} alerte(s)</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-blue-100 text-xs font-label text-light-primary shadow-xs">
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '16px' }}>
              calendar_today
            </span>
            <span>Aujourd&apos;hui : {todayFormatted}</span>
          </span>
        </div>
      </div>

      {/* Collapsible Alerts Panel */}
      {showAlerts && unreadNotifs.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-title text-sm text-light-primary">
              Dernières alertes clients
            </span>
            <button
              type="button"
              onClick={handleMarkNotifsRead}
              className="text-xs font-label text-light-primary hover:underline"
            >
              Tout marquer comme lu
            </button>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {unreadNotifs.slice(0, 6).map((n) => (
              <div
                key={n.id}
                className="text-xs bg-white p-2.5 rounded-lg border border-blue-100 flex items-center justify-between gap-2"
              >
                <span>
                  <strong className="text-light-primary">{n.title}</strong> — {n.message}
                </span>
                {n.dossierId && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = submittedDossiers.find((d) => d.id === n.dossierId);
                      if (target) openDossier(target, 'process');
                    }}
                    className="text-light-secondary font-label shrink-0 hover:underline"
                  >
                    Traiter
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. 4 Clean Professional White KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(isAcceptedView
          ? ([
              {
                key: 'ALL',
                label: 'Demandes acceptées',
                value: totalCount,
                icon: 'task_alt',
                clickable: true,
              },
              {
                key: '__UNPAID__',
                label: 'À payer',
                value: unpaidAcceptedCount,
                icon: 'schedule',
                clickable: true,
              },
              {
                key: '__PARTIAL__',
                label: 'Paiement partiel',
                value: partialAcceptedCount,
                icon: 'payments',
                clickable: true,
              },
              {
                key: '__PAID__',
                label: 'Soldées',
                value: paidAcceptedCount,
                icon: 'verified',
                clickable: true,
              },
            ] as const)
          : ([
              {
                key: 'ALL',
                label: 'À traiter',
                value: totalCount,
                icon: 'description',
                clickable: true,
              },
              {
                key: '__PENDING__',
                label: 'En attente',
                value: pendingCount,
                icon: 'schedule',
                clickable: true,
              },
              {
                key: '__INFO_ACCEPTED__',
                label: 'Acceptées',
                value: acceptedCount,
                icon: 'check_circle',
                clickable: false,
              },
              {
                key: '__REFUSED__',
                label: 'Refusées',
                value: refusedCount,
                icon: 'cancel',
                clickable: true,
              },
            ] as const)
        ).map((card) => {
          const active = card.clickable && statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                if (!card.clickable) return;
                setStatusFilter(card.key);
                setCurrentPage(1);
              }}
              className={`text-left rounded-xl bg-white p-4 sm:p-5 border transition-all shadow-xs ${
                card.clickable ? 'hover:shadow-sm cursor-pointer' : 'cursor-default opacity-95'
              } ${
                active
                  ? 'border-light-primary ring-1 ring-light-primary/20'
                  : 'border-light-outline-variant hover:border-light-primary/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm sm:text-[15px] font-title font-semibold text-light-on-surface-variant">
                  {card.label}
                </span>
                <span className="w-9 h-9 rounded-lg bg-light-surface-container-low text-light-primary/80 flex items-center justify-center shrink-0">
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '20px' }}
                  >
                    {card.icon}
                  </span>
                </span>
              </div>
              <p className="font-headline text-3xl sm:text-4xl font-bold text-light-primary mt-3 leading-none">
                {card.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* 3. Clean Horizontal Filter Bar */}
      <div className="bg-white rounded-xl border border-light-outline-variant p-3.5 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs">
          <span className="font-label text-light-on-surface-variant whitespace-nowrap">
            Service :
          </span>
          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value as ServiceFilter);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-2.5 py-1.5 text-xs text-light-primary focus:bg-white focus:border-light-primary focus:outline-none"
          >
            <option value="ALL">Tous</option>
            <option value="HADJ">Hadj</option>
            <option value="OUMRAH">Oumrah</option>
            <option value="FLIGHT">Billet d&apos;avion</option>
            <option value="VISA">Visa</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs">
          <span className="font-label text-light-on-surface-variant whitespace-nowrap">
            Statut :
          </span>
          <select
            value={statusFilter.startsWith('__') ? 'ALL' : statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-2.5 py-1.5 text-xs text-light-primary focus:bg-white focus:border-light-primary focus:outline-none"
          >
            <option value="ALL">Tous</option>
            {PILGRIMAGE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs">
          <span className="font-label text-light-on-surface-variant whitespace-nowrap">
            Inscription :
          </span>
          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as ModeFilter);
              setCurrentPage(1);
            }}
            className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-2.5 py-1.5 text-xs text-light-primary focus:bg-white focus:border-light-primary focus:outline-none"
          >
            <option value="ALL">Toutes</option>
            <option value="INDIVIDUELLE">Individuelle</option>
            <option value="FAMILIALE">Familiale</option>
          </select>
        </label>

        <div className="relative flex-1 min-w-[190px]">
          <span
            className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant leading-none"
            style={{ fontSize: '17px' }}
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Rechercher un demandeur..."
            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 pl-8 pr-3 py-1.5 text-xs focus:bg-white focus:border-light-primary focus:outline-none"
          />
        </div>

        {(serviceFilter !== 'ALL' ||
          statusFilter !== 'ALL' ||
          modeFilter !== 'ALL' ||
          searchQuery.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setServiceFilter('ALL');
              setStatusFilter('ALL');
              setModeFilter('ALL');
              setSearchQuery('');
              setCurrentPage(1);
            }}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-light-primary text-white font-label text-xs hover:bg-light-primary-container transition-colors"
          >
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '15px' }}>
              filter_alt_off
            </span>
            <span>Réinitialiser</span>
          </button>
        )}
      </div>

      {/* 4. Structured Requests Table */}
      <div className="bg-white rounded-xl border border-light-outline-variant shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EEF4FF]/70 border-b border-light-outline-variant text-xs font-label text-light-primary">
                <th className="py-3 px-4">Réf.</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Demandeur</th>
                <th className="py-3 px-3 text-center">Pèlerins</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 text-xs sm:text-sm">
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-sm text-light-on-surface-variant"
                  >
                    Aucune demande ne correspond à vos critères.
                  </td>
                </tr>
              ) : (
                paginated.map((d) => {
                  const cat = getCategory(d);
                  const typeMeta =
                    cat === 'HADJ'
                      ? { label: 'Hadj', icon: 'mosque', color: 'text-light-primary' }
                      : cat === 'OUMRAH'
                        ? { label: 'Oumrah', icon: 'auto_awesome', color: 'text-emerald-700' }
                        : cat === 'VISA'
                          ? { label: 'Visa', icon: 'badge', color: 'text-light-secondary' }
                          : { label: 'Billet', icon: 'flight_takeoff', color: 'text-blue-700' };
                  const statusGroup = getStatusGroup(d.status);
                  const { appointment } = parseAppointmentFromAdminNote(d.adminNote);

                  return (
                    <tr
                      key={d.id}
                      className="hover:bg-light-surface-container-low/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-light-primary whitespace-nowrap">
                        {d.reference}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 font-label text-xs text-light-primary">
                          {cat === 'HADJ' ? (
                            <img
                              src="/images/icon-hadj.png"
                              alt="Hadj"
                              className="w-6 h-6 object-contain shrink-0"
                            />
                          ) : cat === 'OUMRAH' ? (
                            <img
                              src="/images/icon-oumrah.png"
                              alt="Oumrah"
                              className="w-6 h-6 object-contain shrink-0"
                            />
                          ) : cat === 'FLIGHT' ? (
                            <img
                              src="/images/icon-billet.png"
                              alt="Billet"
                              className="w-6 h-6 object-contain shrink-0"
                            />
                          ) : (
                            <img
                              src="/images/icon-visa.png"
                              alt="Visa"
                              className="w-6 h-6 object-contain shrink-0"
                            />
                          )}
                          <span>{typeMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <p className="font-title text-sm text-light-primary leading-tight">
                          {d.fullName}
                        </p>
                        <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                          {d.pilgrims.length > 0
                            ? `${d.registrationMode === 'FAMILIALE' ? 'Famille' : 'Individuelle'} : ${d.pilgrims.length} membre${d.pilgrims.length > 1 ? 's' : ''}`
                            : d.requestType}
                        </p>
                      </td>

                      <td className="py-3.5 px-3 text-center font-mono text-sm font-semibold text-light-primary">
                        {d.pilgrims.length > 0 ? d.pilgrims.length : '—'}
                      </td>

                      <td className="py-3.5 px-3 text-xs text-light-on-surface-variant whitespace-nowrap">
                        {d.createdAt}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-label border ${getStatusBadgeClass(
                              d.status
                            )}`}
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '13px' }}
                            >
                              {statusGroup === 'ACCEPTED'
                                ? 'check_circle'
                                : statusGroup === 'REFUSED'
                                  ? 'cancel'
                                  : 'schedule'}
                            </span>
                            <span>{d.status}</span>
                          </span>

                          {isAcceptedView && appointment && (
                            <span
                              title={
                                appointment.clientNote
                                  ? `Client : ${appointment.clientNote}`
                                  : undefined
                              }
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-label border ${
                                appointment.status === 'CONFIRME' ||
                                appointment.status === 'EFFECTUE'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : appointment.status === 'REPORT_DEMANDE'
                                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              <span
                                className="material-symbols-outlined leading-none"
                                style={{ fontSize: '12px' }}
                              >
                                {appointment.status === 'EFFECTUE'
                                  ? 'task_alt'
                                  : appointment.status === 'CONFIRME'
                                    ? 'event_available'
                                    : appointment.status === 'REPORT_DEMANDE'
                                      ? 'event_repeat'
                                      : 'event'}
                              </span>
                              <span>
                                {APPOINTMENT_STATUS_LABELS[appointment.status]} ·{' '}
                                {formatAppointmentDateFr(appointment.date)} ({appointment.time})
                              </span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDossier(d, 'view')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-primary text-white text-[11px] font-label hover:bg-light-primary-container transition-colors"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '14px' }}
                            >
                              visibility
                            </span>
                            <span>Voir</span>
                          </button>

                          {isAcceptedView ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openAppointmentModal(d, appointment)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-label transition-colors ${
                                  !appointment || appointment.status === 'REPORT_DEMANDE'
                                    ? 'bg-light-secondary text-white hover:bg-light-tertiary'
                                    : appointment.status === 'EFFECTUE'
                                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                      : 'border border-light-primary/30 bg-white text-light-primary hover:bg-light-surface-container-low'
                                }`}
                              >
                                <span
                                  className="material-symbols-outlined leading-none"
                                  style={{ fontSize: '14px' }}
                                >
                                  {appointment?.status === 'EFFECTUE' ? 'task_alt' : 'event'}
                                </span>
                                <span>
                                  {!appointment
                                    ? 'Proposer RDV'
                                    : appointment.status === 'REPORT_DEMANDE'
                                      ? 'Reprogrammer'
                                      : appointment.status === 'EFFECTUE'
                                        ? 'RDV effectué'
                                        : 'Modifier RDV'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setPaymentModalDossierId(d.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-600 text-white text-[11px] font-label hover:bg-emerald-700 transition-colors"
                              >
                                <span
                                  className="material-symbols-outlined leading-none"
                                  style={{ fontSize: '14px' }}
                                >
                                  payments
                                </span>
                                <span>Paiement</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => openDossier(d, 'process')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-600 text-white text-[11px] font-label hover:bg-blue-700 transition-colors"
                              >
                                <span
                                  className="material-symbols-outlined leading-none"
                                  style={{ fontSize: '14px' }}
                                >
                                  edit_square
                                </span>
                                <span>Traiter</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDossier(d)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-600 text-white text-[11px] font-label hover:bg-red-700 transition-colors"
                              >
                                <span
                                  className="material-symbols-outlined leading-none"
                                  style={{ fontSize: '14px' }}
                                >
                                  delete
                                </span>
                                <span>Supprimer</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Pagination Footer */}
        <div className="px-4 py-3 border-t border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-3 text-xs text-light-on-surface-variant">
          <span>
            Affichage de <strong>{rangeStart}</strong> à <strong>{rangeEnd}</strong> sur{' '}
            <strong>{filtered.length}</strong> demande{filtered.length > 1 ? 's' : ''}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low disabled:opacity-40"
              aria-label="Page précédente"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1)
              .slice(0, 7)
              .map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded font-label text-xs flex items-center justify-center transition-colors ${
                    page === safePage
                      ? 'bg-light-primary text-white'
                      : 'border border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  {page}
                </button>
              ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 rounded border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low disabled:opacity-40"
              aria-label="Page suivante"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* ==================== MODAL: PROPOSER / GÉRER UN RENDEZ-VOUS ==================== */}
      {appointmentDossierId !== null &&
        (() => {
          const target = submittedDossiers.find((d) => d.id === appointmentDossierId);
          if (!target) return null;
          const existingAppt = parseAppointmentFromAdminNote(target.adminNote).appointment;
          const todayIso = new Date().toISOString().slice(0, 10);
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Gérer le rendez-vous"
              onClick={() => setAppointmentDossierId(null)}
            >
              <div
                className="w-full max-w-lg bg-white rounded-2xl border border-light-outline-variant shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-4 border-b border-light-outline-variant bg-[#EEF4FF]/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-lg bg-light-secondary text-white flex items-center justify-center">
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '20px' }}
                      >
                        event
                      </span>
                    </span>
                    <div>
                      <h3 className="font-title text-base text-light-primary">
                        {existingAppt ? 'Modifier / Suivre le rendez-vous' : 'Proposer un rendez-vous'}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant">
                        {target.fullName} · <span className="font-mono">{target.reference}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppointmentDossierId(null)}
                    className="w-8 h-8 rounded-full border border-light-outline-variant bg-white text-light-primary flex items-center justify-center"
                  >
                    <span
                      className="material-symbols-outlined leading-none"
                      style={{ fontSize: '18px' }}
                    >
                      close
                    </span>
                  </button>
                </div>

                <form
                  onSubmit={(e) => handleSendAppointment(e, target, false)}
                  className="p-5 space-y-4"
                >
                  {existingAppt?.status === 'REPORT_DEMANDE' && existingAppt.clientNote && (
                    <div className="p-3 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-950 space-y-0.5">
                      <strong className="font-label block">
                        Demande de report du client :
                      </strong>
                      <p>{existingAppt.clientNote}</p>
                    </div>
                  )}

                  {existingAppt?.status === 'CONFIRME' && (
                    <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                      <span
                        className="material-symbols-outlined leading-none text-emerald-700"
                        style={{ fontSize: '18px' }}
                      >
                        event_available
                      </span>
                      <span>
                        Le client a <strong>confirmé sa présence</strong> pour le{' '}
                        {formatAppointmentDateFr(existingAppt.date)} à {existingAppt.time}.
                      </span>
                    </div>
                  )}

                  {target.remainingAmount > 0 && (
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between text-xs">
                      <span className="text-light-on-surface-variant">
                        Montant dû inclus dans la notification :
                      </span>
                      <strong className="font-mono text-light-secondary">
                        {formatFcfa(target.remainingAmount)}
                      </strong>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-label text-light-primary">
                        Date du rendez-vous *
                      </span>
                      <input
                        required
                        type="date"
                        min={todayIso}
                        value={appointmentForm.date}
                        onChange={(e) =>
                          setAppointmentForm((prev) => ({ ...prev, date: e.target.value }))
                        }
                        className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 px-3 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-label text-light-primary">Heure *</span>
                      <input
                        required
                        type="time"
                        value={appointmentForm.time}
                        onChange={(e) =>
                          setAppointmentForm((prev) => ({ ...prev, time: e.target.value }))
                        }
                        className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 px-3 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-label text-light-primary">
                      Message d&apos;accompagnement (optionnel)
                    </span>
                    <textarea
                      rows={3}
                      value={appointmentForm.message}
                      onChange={(e) =>
                        setAppointmentForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      placeholder="Ex. Merci d'apporter les passeports originaux et l'acompte à l'agence Salam SARL..."
                      className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 px-3 py-2 text-xs resize-none focus:bg-white focus:border-light-primary focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                    {existingAppt && existingAppt.status !== 'EFFECTUE' ? (
                      <button
                        type="button"
                        disabled={sendingAppointment}
                        onClick={(e) => handleSendAppointment(e, target, true)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-label hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <span
                          className="material-symbols-outlined leading-none"
                          style={{ fontSize: '16px' }}
                        >
                          task_alt
                        </span>
                        <span>Marquer effectué</span>
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAppointmentDossierId(null)}
                        className="px-4 py-2 rounded-lg border border-light-outline-variant text-xs font-label text-light-on-surface"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        disabled={sendingAppointment}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-light-primary text-white text-xs font-label hover:bg-light-primary-container disabled:opacity-50"
                      >
                        <span
                          className="material-symbols-outlined leading-none"
                          style={{ fontSize: '16px' }}
                        >
                          send
                        </span>
                        <span>
                          {sendingAppointment
                            ? 'Envoi...'
                            : existingAppt
                              ? 'Mettre à jour'
                              : 'Envoyer le rendez-vous'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          );
        })()}

      {/* ==================== MODAL: SUIVI & ENCAISSEMENT PAIEMENTS ==================== */}
      {paymentModalDossierId !== null &&
        (() => {
          const target = submittedDossiers.find((d) => d.id === paymentModalDossierId);
          if (!target) return null;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Suivi des paiements"
              onClick={() => setPaymentModalDossierId(null)}
            >
              <div
                className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-light-outline-variant shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-4 border-b border-light-outline-variant bg-[#EEF4FF]/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '20px' }}
                      >
                        payments
                      </span>
                    </span>
                    <div>
                      <h3 className="font-title text-base text-light-primary">
                        Paiements — {target.fullName}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant font-mono">
                        {target.reference}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentModalDossierId(null)}
                    className="w-8 h-8 rounded-full border border-light-outline-variant bg-white text-light-primary flex items-center justify-center"
                  >
                    <span
                      className="material-symbols-outlined leading-none"
                      style={{ fontSize: '18px' }}
                    >
                      close
                    </span>
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                        Montant total
                      </span>
                      <p className="font-mono text-base font-bold text-light-primary mt-1">
                        {formatFcfa(target.totalAmount)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                        Total payé
                      </span>
                      <p className="font-mono text-base font-bold text-emerald-700 mt-1">
                        {formatFcfa(target.paidAmount)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                      <span className="text-[11px] font-label uppercase text-light-on-surface-variant block">
                        Reste à payer
                      </span>
                      <p className="font-mono text-base font-bold text-light-secondary mt-1">
                        {formatFcfa(target.remainingAmount)}
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => handleRecordPayment(e, target.id)}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-light-outline-variant/60"
                  >
                    <input
                      required
                      type="number"
                      min={1000}
                      placeholder="Montant FCFA"
                      value={paymentForm.amount}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                      className="rounded-lg border border-light-outline-variant px-3 py-2 text-xs"
                    />
                    <select
                      value={paymentForm.method}
                      onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                      className="rounded-lg border border-light-outline-variant px-3 py-2 text-xs"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Réf. reçu (opt.)"
                      value={paymentForm.reference}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, reference: e.target.value })
                      }
                      className="rounded-lg border border-light-outline-variant px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-label hover:bg-emerald-700"
                    >
                      + Encaisser
                    </button>
                  </form>

                  <div className="space-y-1.5">
                    <p className="text-xs font-label uppercase text-light-on-surface-variant">
                      Historique ({target.payments.length})
                    </p>
                    {target.payments.length === 0 ? (
                      <p className="text-xs text-light-on-surface-variant italic">
                        Aucun versement enregistré pour le moment.
                      </p>
                    ) : (
                      target.payments.map((pay) => (
                        <div
                          key={pay.id}
                          className="text-xs flex flex-wrap items-center justify-between gap-2 bg-light-surface-container-low px-3 py-2 rounded-lg"
                        >
                          <span>
                            <strong className="font-mono text-emerald-700">
                              +{formatFcfa(pay.amount)}
                            </strong>{' '}
                            · {pay.method}
                            {pay.reference ? ` · Réf. ${pay.reference}` : ''}
                          </span>
                          <span className="text-light-on-surface-variant">
                            {new Date(pay.paidAt).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
