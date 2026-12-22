'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SalamLogo } from '@/components/SalamLogo';
import { PilgrimageRegistrationModal } from '@/components/PilgrimageRegistrationModal';
import type { OmraPackage } from '@/data/salamData';
import type { SafeClient } from '@/lib/clientAuth';
import {
  APPOINTMENT_STATUS_LABELS,
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPES,
  formatAppointmentDateFr,
  formatFcfa,
  getStatusBadgeClass,
  isPilgrimInfoComplete,
  parseAppointmentFromAdminNote,
  type FullDossierDTO,
  type NotificationDTO,
} from '@/lib/pilgrimage';

interface ClientSpacePageProps {
  initialClient: SafeClient | null;
  initialDossiers: FullDossierDTO[];
  initialNotifications: NotificationDTO[];
  packages: OmraPackage[];
  initialAuthMode?: 'login' | 'register';
  nextAction?: string | null;
  nextPackageId?: string | null;
}

export function ClientSpacePage({
  initialClient,
  initialDossiers,
  initialNotifications,
  packages,
  initialAuthMode = 'login',
  nextAction = null,
  nextPackageId = null,
}: ClientSpacePageProps) {
  const router = useRouter();
  const [client, setClient] = useState<SafeClient | null>(initialClient);
  const [dossiers, setDossiers] = useState<FullDossierDTO[]>(initialDossiers);
  const [notifications, setNotifications] = useState<NotificationDTO[]>(initialNotifications);
  const [loading, setLoading] = useState(false);

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialAuthMode);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);

  // Sidebar navigation & selected service in "Mes demandes"
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'dossiers' | 'drafts' | 'payments' | 'notifications' | 'profile'
  >('dashboard');
  const [selectedService, setSelectedService] = useState<
    'HADJ' | 'OUMRAH' | 'FLIGHT' | 'VISA' | null
  >(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pilgrimage registration modal (new or resuming a draft)
  const [pilgrimageModal, setPilgrimageModal] = useState<{
    open: boolean;
    type: 'HADJ' | 'OUMRAH';
    packageId: string | null;
    draft?: FullDossierDTO | null;
  }>({
    open: Boolean(initialClient && (nextAction === 'hadj' || nextAction === 'omra')),
    type: nextAction === 'hadj' ? 'HADJ' : 'OUMRAH',
    packageId: nextPackageId,
    draft: null,
  });

  // Upload, accordion & draft deletion state
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [deletingDraftId, setDeletingDraftId] = useState<number | null>(null);
  const [expandedDossiers, setExpandedDossiers] = useState<Record<number, boolean>>({});
  const [expandedPilgrims, setExpandedPilgrims] = useState<Record<number, boolean>>({});
  const [rescheduleOpenId, setRescheduleOpenId] = useState<number | null>(null);
  const [rescheduleNoteByDossier, setRescheduleNoteByDossier] = useState<Record<number, string>>(
    {}
  );
  const [respondingApptId, setRespondingApptId] = useState<number | null>(null);
  const [uploadDocTypeByPilgrim, setUploadDocTypeByPilgrim] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const toggleDossierAccordion = (dossierId: number) => {
    setExpandedDossiers((prev) => ({ ...prev, [dossierId]: !prev[dossierId] }));
  };

  const togglePilgrimAccordion = (pilgrimId: number) => {
    setExpandedPilgrims((prev) => ({ ...prev, [pilgrimId]: !prev[pilgrimId] }));
  };

  const refreshClientData = async () => {
    const res = await fetch('/api/client/dossiers');
    const data = (await res.json()) as {
      authenticated: boolean;
      client: SafeClient | null;
      dossiers: FullDossierDTO[];
      notifications: NotificationDTO[];
    };
    if (data.authenticated && data.client) {
      setClient(data.client);
      setDossiers(data.dossiers);
      setNotifications(data.notifications);
    } else {
      setClient(null);
      setDossiers([]);
      setNotifications([]);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/client/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = (await res.json()) as { client?: SafeClient; error?: string };
      if (!res.ok || !data.client) {
        setAuthError(data.error || 'Identifiants invalides.');
        return;
      }
      if (nextAction === 'devis') {
        router.push('/#devis');
        router.refresh();
        return;
      }
      if (nextAction === 'hadj') {
        router.push('/hadj');
        router.refresh();
        return;
      }
      await refreshClientData();
      if (nextAction === 'omra') {
        setPilgrimageModal({
          open: true,
          type: 'OUMRAH',
          packageId: nextPackageId,
        });
      }
      router.refresh();
    } catch {
      setAuthError('Impossible de joindre le serveur.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/client/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail, password: regPassword }),
      });
      const data = (await res.json()) as { client?: SafeClient; error?: string };
      if (!res.ok || !data.client) {
        setAuthError(data.error || 'Impossible de créer votre compte client.');
        return;
      }
      window.location.href = '/completer-profil';
    } catch {
      setAuthError('Impossible de joindre le serveur.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleContinue = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const check = await fetch('/api/client/auth/google', { redirect: 'manual' });
      if (check.status === 503) {
        const data = (await check.json()) as { error?: string };
        setAuthError(
          data.error ||
            "La connexion Google n'est pas encore configurée. Utilisez le formulaire ci-dessus."
        );
        setGoogleLoading(false);
        return;
      }
      window.location.href = '/api/client/auth/google';
    } catch {
      window.location.href = '/api/client/auth/google';
    }
  };

  const handleFacebookContinue = async () => {
    setAuthError(null);
    setFacebookLoading(true);
    try {
      const check = await fetch('/api/client/auth/facebook', { redirect: 'manual' });
      if (check.status === 503) {
        const data = (await check.json()) as { error?: string };
        setAuthError(
          data.error ||
            "La connexion Facebook n'est pas encore configurée. Ajoutez FACEBOOK_APP_ID et FACEBOOK_APP_SECRET dans .env."
        );
        setFacebookLoading(false);
        return;
      }
      window.location.href = '/api/client/auth/facebook';
    } catch {
      window.location.href = '/api/client/auth/facebook';
    }
  };

  const handleLogout = async () => {
    await fetch('/api/client/auth/logout', { method: 'POST' });
    setClient(null);
    setDossiers([]);
    setNotifications([]);
    router.refresh();
  };

  const handleDeleteDraft = async (draftId: number) => {
    setDeletingDraftId(draftId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/client/dossiers/${draftId}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Impossible de supprimer ce brouillon.');
      }
      setDossiers((prev) => prev.filter((d) => d.id !== draftId));
      setFeedback('Brouillon supprimé.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erreur lors de la suppression.');
    } finally {
      setDeletingDraftId(null);
    }
  };

  const handleRespondAppointment = async (
    dossierId: number,
    action: 'CONFIRM' | 'RESCHEDULE'
  ) => {
    const clientNote = (rescheduleNoteByDossier[dossierId] || '').trim();
    if (action === 'RESCHEDULE' && !clientNote) {
      setFeedback('Veuillez indiquer vos disponibilités avant d’envoyer la demande de report.');
      return;
    }

    setRespondingApptId(dossierId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/client/dossiers/${dossierId}/appointment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, clientNote }),
      });
      const data = (await res.json()) as { dossier?: FullDossierDTO; error?: string };
      if (!res.ok || !data.dossier) {
        throw new Error(data.error || 'Impossible de mettre à jour le rendez-vous.');
      }
      setDossiers((prev) => prev.map((d) => (d.id === data.dossier!.id ? data.dossier! : d)));
      setRescheduleOpenId(null);
      setFeedback(
        action === 'CONFIRM'
          ? 'Votre présence au rendez-vous est confirmée ! L’agence Salam SARL a été notifiée.'
          : 'Votre demande d’un autre créneau a bien été envoyée à Salam SARL.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erreur lors de la réponse au rendez-vous.');
    } finally {
      setRespondingApptId(null);
    }
  };

  const handleMarkNotificationsRead = async () => {
    await fetch('/api/client/notifications/read', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleUploadDocument = async (
    pilgrimId: number,
    file: File,
    docType: string,
    replaceDocumentId?: number
  ) => {
    const key = replaceDocumentId ? `replace-${replaceDocumentId}` : `add-${pilgrimId}`;
    setUploadingKey(key);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('docType', docType);
      if (replaceDocumentId) {
        fd.append('replaceDocumentId', String(replaceDocumentId));
      }

      const res = await fetch(`/api/pilgrims/${pilgrimId}/documents`, {
        method: 'POST',
        body: fd,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de l'envoi du document.");
      }

      setFeedback(
        replaceDocumentId
          ? 'Document remplacé avec succès. L’agence a été notifiée.'
          : 'Document ajouté avec succès. L’agence a été notifiée.'
      );
      await refreshClientData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erreur lors de l'envoi.");
    } finally {
      setUploadingKey(null);
    }
  };

  // ==================== UNAUTHENTICATED FULL PAGE ====================
  if (!client) {
    return (
      <div className="min-h-screen bg-light-surface flex flex-col justify-center items-center px-4 py-10">
        <div className="w-full max-w-md bg-light-surface-container-lowest rounded-xl border border-light-outline-variant shadow-sm p-7 sm:p-8">
          <div className="flex flex-col items-center text-center gap-2 mb-5">
            <SalamLogo />
            <h1 className="font-headline text-headline-md text-light-primary leading-tight">
              {authMode === 'login' ? 'Connexion Salam SARL' : 'Créer un compte client'}
            </h1>
          </div>

          {nextAction && (
            <div className="mb-4 p-3 rounded-md bg-blue-50 border border-blue-200 text-xs text-light-primary">
              Connectez-vous ou créez votre compte client Salam SARL pour poursuivre votre demande.
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-md bg-light-error-container border border-light-error text-light-on-error-container text-sm"
            >
              {authError}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  Adresse e-mail
                </span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-light-on-surface">
                  Mot de passe
                </span>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 pr-12 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-primary"
                    aria-label={
                      showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                    }
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
              >
                <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  login
                </span>
              </button>

              <div className="mt-2 pt-4 border-t border-light-outline-variant text-center text-body-md text-light-on-surface-variant">
                Vous n&apos;avez pas encore de compte ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  Créer un compte client
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-3.5">
              <form onSubmit={handleRegister} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-light-on-surface">Adresse e-mail</span>
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs text-light-on-surface">
                    Mot de passe (min. 6 caractères)
                  </span>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 pr-11 text-sm focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-primary"
                      aria-label={
                        showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                      }
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-1 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
                >
                  <span>{loading ? 'Création en cours...' : "S'inscrire"}</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    person_add
                  </span>
                </button>
              </form>

              <div className="flex items-center gap-3 text-xs text-light-on-surface-variant">
                <span className="flex-1 h-px bg-light-outline-variant" />
                <span>ou</span>
                <span className="flex-1 h-px bg-light-outline-variant" />
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={handleGoogleContinue}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full border border-light-outline-variant bg-white text-light-on-surface font-label text-sm hover:bg-light-surface-container-low disabled:opacity-60 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
                    />
                  </svg>
                  <span>
                    {googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={facebookLoading}
                  onClick={handleFacebookContinue}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full border border-light-outline-variant bg-white text-light-on-surface font-label text-sm hover:bg-light-surface-container-low disabled:opacity-60 transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#1877F2"
                      d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
                    />
                  </svg>
                  <span>
                    {facebookLoading ? 'Redirection vers Facebook...' : 'Continuer avec Facebook'}
                  </span>
                </button>
              </div>

              <div className="pt-3 border-t border-light-outline-variant text-center text-sm text-light-on-surface-variant">
                Vous avez déjà un compte ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className="font-label text-light-secondary hover:underline"
                >
                  Se connecter
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-light-outline-variant text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-light-primary hover:text-light-secondary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Retour au site Salam SARL</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== AUTHENTICATED FULL PAGE DASHBOARD WITH SIDEBAR ====================
  const draftDossiers = dossiers.filter((d) => d.status === 'Brouillon');
  const submittedDossiers = dossiers.filter((d) => d.status !== 'Brouillon');
  const getDossierCategory = (d: FullDossierDTO): 'HADJ' | 'OUMRAH' | 'FLIGHT' | 'VISA' => {
    if (d.pilgrimageType === 'HADJ' || /hadj/i.test(d.requestType)) return 'HADJ';
    if (d.pilgrimageType === 'OUMRAH' || /oumra|omra/i.test(d.requestType)) return 'OUMRAH';
    if (/visa/i.test(d.requestType)) return 'VISA';
    return 'FLIGHT';
  };
  const dossiersByService = {
    HADJ: submittedDossiers.filter((d) => getDossierCategory(d) === 'HADJ'),
    OUMRAH: submittedDossiers.filter((d) => getDossierCategory(d) === 'OUMRAH'),
    FLIGHT: submittedDossiers.filter((d) => getDossierCategory(d) === 'FLIGHT'),
    VISA: submittedDossiers.filter((d) => getDossierCategory(d) === 'VISA'),
  };
  const serviceCards: {
    id: 'HADJ' | 'OUMRAH' | 'FLIGHT' | 'VISA';
    title: string;
    subtitle: string;
    icon: string;
    accent: 'blue' | 'orange';
    actionHref?: string;
    actionLabel: string;
  }[] = [
    {
      id: 'HADJ',
      title: 'Hadj',
      subtitle: 'Grand Pèlerinage · Dossiers individuels & familiaux',
      icon: 'mosque',
      accent: 'blue',
      actionHref: '/hadj',
      actionLabel: "S'inscrire au Hadj",
    },
    {
      id: 'OUMRAH',
      title: 'Oumrah',
      subtitle: 'Petit Pèlerinage · Forfaits & départs encadrés',
      icon: 'auto_awesome',
      accent: 'orange',
      actionLabel: "S'inscrire à la Oumrah",
    },
    {
      id: 'FLIGHT',
      title: "Billet d'avion",
      subtitle: 'Billetterie internationale & réservations de vols',
      icon: 'flight_takeoff',
      accent: 'blue',
      actionHref: '/#devis',
      actionLabel: 'Demander un billet',
    },
    {
      id: 'VISA',
      title: 'Visa',
      subtitle: 'Assistance visa & dossiers consulaires',
      icon: 'badge',
      accent: 'orange',
      actionHref: '/#devis',
      actionLabel: 'Demander un visa',
    },
  ];
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const totalPilgrims = submittedDossiers.reduce((sum, d) => sum + d.pilgrims.length, 0);
  const totalPaid = submittedDossiers.reduce((sum, d) => sum + d.paidAmount, 0);
  const totalRemaining = submittedDossiers.reduce((sum, d) => sum + d.remainingAmount, 0);

  const sidebarItems: {
    id: 'dashboard' | 'dossiers' | 'drafts' | 'payments' | 'notifications' | 'profile';
    label: string;
    icon: string;
    badge?: number;
    badgeTone?: 'orange' | 'blue';
  }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: 'dashboard' },
    {
      id: 'dossiers',
      label: 'Mes demandes',
      icon: 'folder_open',
      badge: submittedDossiers.length || undefined,
      badgeTone: 'blue',
    },
    {
      id: 'drafts',
      label: 'Mes brouillons',
      icon: 'drafts',
      badge: draftDossiers.length || undefined,
      badgeTone: 'orange',
    },
    { id: 'payments', label: 'Paiements', icon: 'payments' },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'notifications',
      badge: unreadCount || undefined,
      badgeTone: 'orange',
    },
    { id: 'profile', label: 'Mon profil', icon: 'person' },
  ];

  const formatPeriodTitle = (label: string | null | undefined, fallback: string) => {
    if (!label) return fallback;
    return label
      .replace(/\s*—\s*Contingent encadré\s*\([^)]*\)/gi, '')
      .replace(/\s*·\s*/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const renderDossierCard = (dossier: FullDossierDTO) => {
    const isDossierOpen = Boolean(expandedDossiers[dossier.id]);
    return (
      <article
        key={dossier.id}
        className="rounded-xl border border-light-outline-variant bg-white shadow-sm overflow-hidden"
      >
        {/* Collapsible Dossier Header */}
        <button
          type="button"
          onClick={() => toggleDossierAccordion(dossier.id)}
          aria-expanded={isDossierOpen}
          className="w-full p-5 sm:p-6 flex flex-wrap items-start justify-between gap-3 text-left hover:bg-light-surface-container-low/40 transition-colors"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-light-primary">
                {dossier.reference}
              </span>
              {dossier.pilgrimageType ? (
                <span className="text-xs font-label px-2 py-0.5 rounded bg-light-primary/10 text-light-primary">
                  {dossier.pilgrimageType} · {dossier.registrationMode}
                </span>
              ) : (
                <span className="text-xs font-label px-2 py-0.5 rounded bg-light-secondary/10 text-light-secondary">
                  {dossier.requestType}
                </span>
              )}
              <span className="text-xs text-light-on-surface-variant">
                Soumise le {dossier.createdAt}
              </span>
            </div>
            <h3 className="font-title text-title-lg text-light-primary mt-1">
              {dossier.packageTitle || dossier.requestType}
            </h3>
            <p className="text-sm text-light-on-surface-variant">
              {formatPeriodTitle(dossier.periodLabel, dossier.destinationAndDates)} · Responsable :{' '}
              <strong>{dossier.fullName}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            {(() => {
              const appt = parseAppointmentFromAdminNote(dossier.adminNote).appointment;
              if (!appt) return null;
              return (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-label border ${
                    appt.status === 'CONFIRME' || appt.status === 'EFFECTUE'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : appt.status === 'REPORT_DEMANDE'
                        ? 'bg-orange-50 text-orange-800 border-orange-200'
                        : 'bg-blue-50 text-light-primary border-blue-200'
                  }`}
                >
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '14px' }}
                  >
                    event
                  </span>
                  <span>
                    RDV · {formatAppointmentDateFr(appt.date)} ({appt.time})
                  </span>
                </span>
              );
            })()}
            <span
              className={`px-3 py-1 rounded-full text-xs font-label border ${getStatusBadgeClass(
                dossier.status
              )}`}
            >
              {dossier.status}
            </span>
            <span
              className={`material-symbols-outlined text-light-primary transition-transform duration-200 leading-none ${
                isDossierOpen ? 'rotate-180' : ''
              }`}
              style={{ fontSize: '24px' }}
            >
              expand_more
            </span>
          </div>
        </button>

      {/* Collapsible Dossier Body */}
        {isDossierOpen && (
          <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 border-t border-light-outline-variant space-y-5">

      {(() => {
        const { appointment, plainNote } = parseAppointmentFromAdminNote(dossier.adminNote);
        const isRescheduling = rescheduleOpenId === dossier.id;
        return (
          <>
            {appointment && (
              <div className="p-4 rounded-xl bg-[#EEF4FF] border border-blue-200 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-9 h-9 rounded-lg bg-light-primary text-white flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '20px' }}
                      >
                        event
                      </span>
                    </span>
                    <div>
                      <p className="font-title text-sm text-light-primary">
                        Rendez-vous à l&apos;agence Salam SARL
                      </p>
                      <p className="text-xs text-light-on-surface mt-0.5">
                        Le <strong>{formatAppointmentDateFr(appointment.date)}</strong> à{' '}
                        <strong>{appointment.time}</strong> · Bamako, Mali
                      </p>
                      {appointment.message && (
                        <p className="text-xs text-light-on-surface-variant mt-1">
                          {appointment.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-label border ${
                      appointment.status === 'CONFIRME' || appointment.status === 'EFFECTUE'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : appointment.status === 'REPORT_DEMANDE'
                          ? 'bg-orange-50 text-orange-800 border-orange-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {APPOINTMENT_STATUS_LABELS[appointment.status]}
                  </span>
                </div>

                {appointment.status === 'REPORT_DEMANDE' && appointment.clientNote && (
                  <p className="text-xs text-orange-900 bg-orange-50/80 border border-orange-200 rounded-lg px-3 py-2">
                    <strong>Votre disponibilité envoyée :</strong> {appointment.clientNote}
                  </p>
                )}

                {appointment.status === 'PROPOSE' && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={respondingApptId === dossier.id}
                        onClick={() => handleRespondAppointment(dossier.id, 'CONFIRM')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-label hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <span
                          className="material-symbols-outlined leading-none"
                          style={{ fontSize: '16px' }}
                        >
                          check_circle
                        </span>
                        <span>
                          {respondingApptId === dossier.id
                            ? 'Confirmation...'
                            : 'Confirmer ma présence'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRescheduleOpenId(isRescheduling ? null : dossier.id)
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-light-outline-variant bg-white text-light-primary text-xs font-label hover:bg-light-surface-container-low"
                      >
                        <span
                          className="material-symbols-outlined leading-none"
                          style={{ fontSize: '16px' }}
                        >
                          event_repeat
                        </span>
                        <span>Demander un autre créneau</span>
                      </button>
                    </div>

                    {isRescheduling && (
                      <div className="p-3 rounded-lg bg-white border border-blue-200 space-y-2">
                        <textarea
                          rows={2}
                          value={rescheduleNoteByDossier[dossier.id] || ''}
                          onChange={(e) =>
                            setRescheduleNoteByDossier((prev) => ({
                              ...prev,
                              [dossier.id]: e.target.value,
                            }))
                          }
                          placeholder="Indiquez vos jours et horaires disponibles (ex. Jeudi matin vers 10h)..."
                          className="w-full rounded-md border border-light-outline-variant px-3 py-2 text-xs resize-none focus:border-light-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRescheduleOpenId(null)}
                            className="px-3 py-1.5 rounded-md border border-light-outline-variant text-xs font-label"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            disabled={respondingApptId === dossier.id}
                            onClick={() => handleRespondAppointment(dossier.id, 'RESCHEDULE')}
                            className="px-4 py-1.5 rounded-md bg-light-primary text-white text-xs font-label hover:bg-light-primary-container disabled:opacity-50"
                          >
                            Envoyer ma disponibilité
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {plainNote && (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-sm">
                <strong className="block font-label">Message de votre conseiller :</strong>
                <span>{plainNote}</span>
              </div>
            )}
          </>
        );
      })()}

      {(dossier.totalAmount > 0 || dossier.payments.length > 0) && (
        <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant space-y-3">
          <h4 className="font-label text-xs uppercase text-light-primary">Suivi des paiements</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
              <span className="text-xs text-light-on-surface-variant block">Total</span>
              <strong className="text-light-primary font-mono">
                {formatFcfa(dossier.totalAmount)}
              </strong>
            </div>
            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
              <span className="text-xs text-light-on-surface-variant block">Payé</span>
              <strong className="text-emerald-700 font-mono">
                {formatFcfa(dossier.paidAmount)}
              </strong>
            </div>
            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
              <span className="text-xs text-light-on-surface-variant block">Reste à payer</span>
              <strong className="text-light-secondary font-mono">
                {formatFcfa(dossier.remainingAmount)}
              </strong>
            </div>
          </div>

          {dossier.payments.length > 0 && (
            <div className="space-y-1">
              {dossier.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="text-xs flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded border border-light-outline-variant/60"
                >
                  <span>
                    <strong className="font-mono text-emerald-700">
                      +{formatFcfa(pay.amount)}
                    </strong>{' '}
                    · {pay.method}
                    {pay.reference ? ` (Réf. ${pay.reference})` : ''}
                  </span>
                  <span className="text-light-on-surface-variant">
                    {new Date(pay.paidAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {dossier.pilgrims.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-label text-xs uppercase text-light-primary">
              Pèlerins inscrits ({dossier.pilgrims.length}) — Cliquez pour voir les documents
            </h4>
          </div>

          <div className="space-y-2">
            {dossier.pilgrims.map((pilgrim) => {
              const isOpen = Boolean(expandedPilgrims[pilgrim.id]);
              const hasActionNeeded = pilgrim.documents.some(
                (d) => d.status === 'A_CORRIGER' || d.status === 'REFUSE'
              );
              return (
                <div
                  key={pilgrim.id}
                  className="rounded-xl border border-light-outline-variant bg-light-surface-container-low/40 overflow-hidden transition-colors"
                >
                  {/* Collapsible Header */}
                  <button
                    type="button"
                    onClick={() => togglePilgrimAccordion(pilgrim.id)}
                    aria-expanded={isOpen}
                    className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-light-surface-container-low transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-white border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0">
                        <span
                          className="material-symbols-outlined leading-none"
                          style={{ fontSize: '19px' }}
                        >
                          person
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-title text-sm text-light-primary">
                            {pilgrim.firstName} {pilgrim.lastName}
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            {pilgrim.reference}
                          </span>
                          {pilgrim.isResponsible && (
                            <span className="px-2 py-0.5 rounded-full bg-light-secondary/15 text-light-secondary font-label text-[10px]">
                              Responsable
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-light-on-surface-variant mt-0.5">
                          {pilgrim.documents.length} document(s)
                          {hasActionNeeded && (
                            <span className="ml-2 text-light-secondary font-label">
                              · Action requise
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-label border ${getStatusBadgeClass(
                          pilgrim.status
                        )}`}
                      >
                        {pilgrim.status}
                      </span>
                      <span
                        className={`material-symbols-outlined text-light-primary transition-transform duration-200 leading-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        style={{ fontSize: '22px' }}
                      >
                        expand_more
                      </span>
                    </div>
                  </button>

                  {/* Collapsible Body */}
                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 border-t border-light-outline-variant/60 bg-white/70 space-y-3">
                      {pilgrim.adminComment && (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                          <strong>Demande de l&apos;agence :</strong> {pilgrim.adminComment}
                        </div>
                      )}

                      <div className="space-y-2">
                        <p className="text-xs font-label uppercase text-light-on-surface-variant">
                          Documents ({pilgrim.documents.length})
                        </p>
                        {pilgrim.documents.length === 0 ? (
                          <p className="text-xs text-light-on-surface-variant italic">
                            Aucun document transmis pour ce pèlerin.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {pilgrim.documents.map((doc) => (
                              <div
                                key={doc.id}
                                className="p-2.5 rounded-lg bg-white border border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <strong className="text-light-primary">{doc.label}</strong>
                                    <span
                                      className={`px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                                        doc.status
                                      )}`}
                                    >
                                      {DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status}
                                    </span>
                                  </div>
                                  <p className="text-light-on-surface-variant font-mono truncate max-w-[220px]">
                                    {doc.fileName}
                                  </p>
                                  {doc.reviewNote && (
                                    <p className="text-amber-900 font-semibold">
                                      Correction : {doc.reviewNote}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={`/api/documents/${doc.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1 rounded border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low"
                                  >
                                    Voir
                                  </a>
                                  {(doc.status === 'A_CORRIGER' ||
                                    doc.status === 'REFUSE' ||
                                    doc.status === 'EN_ATTENTE') && (
                                    <label className="px-2.5 py-1 rounded bg-light-secondary text-white cursor-pointer hover:bg-light-tertiary">
                                      {uploadingKey === `replace-${doc.id}`
                                        ? 'Envoi...'
                                        : 'Remplacer'}
                                      <input
                                        type="file"
                                        accept=".pdf,image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          if (f) {
                                            handleUploadDocument(
                                              pilgrim.id,
                                              f,
                                              doc.docType,
                                              doc.id
                                            );
                                          }
                                        }}
                                      />
                                    </label>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="pt-2 flex flex-wrap items-center gap-2">
                          <select
                            value={uploadDocTypeByPilgrim[pilgrim.id] || 'PASSPORT'}
                            onChange={(e) =>
                              setUploadDocTypeByPilgrim((prev) => ({
                                ...prev,
                                [pilgrim.id]: e.target.value,
                              }))
                            }
                            className="rounded border border-light-outline-variant bg-white px-2.5 py-1.5 text-xs"
                          >
                            {DOCUMENT_TYPES.map((dt) => (
                              <option key={dt.key} value={dt.key}>
                                {dt.label}
                              </option>
                            ))}
                          </select>
                          <label className="px-3 py-1.5 rounded-full bg-light-primary text-white text-xs font-label cursor-pointer hover:bg-light-primary-container">
                            {uploadingKey === `add-${pilgrim.id}`
                              ? 'Envoi...'
                              : '+ Ajouter une pièce'}
                            <input
                              type="file"
                              accept=".pdf,image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  handleUploadDocument(
                                    pilgrim.id,
                                    f,
                                    uploadDocTypeByPilgrim[pilgrim.id] || 'PASSPORT'
                                  );
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
          </div>
        )}
      </article>
    );
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-start">
        <Link href="/" className="inline-block">
          <SalamLogo variant="header" />
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {sidebarItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id === 'dossiers') setSelectedService(null);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-label transition-colors ${
                active
                  ? 'bg-light-primary text-white shadow-sm'
                  : 'text-light-on-surface hover:bg-light-surface-container-low hover:text-light-primary'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined leading-none"
                  style={{ fontSize: '20px' }}
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : item.badgeTone === 'orange'
                        ? 'bg-light-secondary/15 text-light-secondary'
                        : 'bg-light-primary/10 text-light-primary'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-light-outline-variant space-y-2 px-1">
          <p className="px-2 text-[10px] font-label uppercase tracking-wider text-light-on-surface-variant">
            Nouvelle demande
          </p>
          <Link
            href="/hadj"
            className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-secondary text-white font-label text-xs hover:bg-light-tertiary transition-colors"
          >
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '17px' }}>
              mosque
            </span>
            <span>Inscription Hadj</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setPilgrimageModal({
                open: true,
                type: 'OUMRAH',
                packageId: packages[0]?.id ?? null,
                draft: null,
              });
            }}
            className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-primary/30 text-light-primary font-label text-xs hover:bg-light-primary/5 transition-colors"
          >
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '17px' }}>
              add_circle
            </span>
            <span>Inscription Oumrah</span>
          </button>
        </div>
      </nav>

      <div className="p-3 border-t border-light-outline-variant space-y-1">
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-label text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary"
        >
          <span className="material-symbols-outlined leading-none" style={{ fontSize: '18px' }}>
            public
          </span>
          <span>Retour au site public</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-label text-light-error hover:bg-light-error-container/40"
        >
          <span className="material-symbols-outlined leading-none" style={{ fontSize: '18px' }}>
            logout
          </span>
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-light-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-light-outline-variant sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Right Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-light-outline-variant px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg border border-light-outline-variant text-light-primary"
            aria-label="Ouvrir le menu"
          >
            <span className="material-symbols-outlined leading-none" style={{ fontSize: '22px' }}>
              menu
            </span>
          </button>
          <Link href="/">
            <SalamLogo variant="header" />
          </Link>
          <span className="text-xs font-label text-light-secondary">Mon espace</span>
        </header>

        <main className="flex-1 w-full px-4 sm:px-8 py-6 sm:py-8 space-y-6">
          {/* Header Banner */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary">
                {activeTab === 'dashboard'
                  ? `Bonjour, ${client.fullName || 'cher client'}`
                  : activeTab === 'dossiers'
                    ? 'Mes demandes & dossiers'
                    : activeTab === 'drafts'
                      ? 'Mes brouillons enregistrés'
                      : activeTab === 'payments'
                        ? 'Suivi des paiements'
                        : activeTab === 'notifications'
                          ? "Notifications de l'agence"
                          : 'Mon profil client'}
              </h1>
              <p className="text-sm text-light-on-surface-variant mt-0.5">
                Compte <span className="font-mono text-xs">{client.email}</span>
                {client.phone ? ` · ${client.phone}` : ''}
              </p>
            </div>
            {(!client.fullName || !client.phone || client.phone === 'À renseigner') && (
              <Link
                href="/completer-profil"
                className="px-4 py-2 rounded-full bg-amber-100 border border-amber-300 text-amber-950 font-label text-xs hover:bg-amber-200"
              >
                Compléter mes coordonnées →
              </Link>
            )}
          </div>

          {feedback && (
            <div className="p-3.5 rounded-lg bg-light-primary text-white text-sm font-label flex items-center justify-between gap-2">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-white/80 hover:text-white text-xs"
              >
                Fermer
              </button>
            </div>
          )}

          {/* ==================== TAB: DASHBOARD ==================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Demandes soumises
                  </span>
                  <p className="font-headline text-headline-lg text-light-primary mt-1">
                    {submittedDossiers.length}
                  </p>
                </div>
                <div
                  onClick={() => setActiveTab('drafts')}
                  className="bg-white rounded-xl border border-light-secondary/30 p-4 cursor-pointer hover:shadow-sm transition-shadow"
                >
                  <span className="text-xs font-label uppercase text-light-secondary">
                    Brouillons en cours
                  </span>
                  <p className="font-headline text-headline-lg text-light-secondary mt-1">
                    {draftDossiers.length}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Pèlerins inscrits
                  </span>
                  <p className="font-headline text-headline-lg text-light-primary mt-1">
                    {totalPilgrims}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Reste à payer
                  </span>
                  <p className="font-mono text-title-md text-light-secondary font-bold mt-2">
                    {formatFcfa(totalRemaining)}
                  </p>
                </div>
              </div>

              {draftDossiers.length > 0 && (
                <section className="rounded-xl border border-light-secondary/30 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-title text-title-md text-light-primary flex items-center gap-2">
                      <span
                        className="material-symbols-outlined text-light-secondary leading-none"
                        style={{ fontSize: '20px' }}
                      >
                        drafts
                      </span>
                      <span>Brouillons à reprendre ({draftDossiers.length})</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('drafts')}
                      className="text-xs font-label text-light-secondary hover:underline"
                    >
                      Voir tout →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {draftDossiers.slice(0, 2).map((draft) => (
                      <div
                        key={draft.id}
                        className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <span className="font-mono text-xs font-bold text-light-primary">
                            {draft.reference}
                          </span>
                          <p className="font-title text-sm text-light-primary">
                            {draft.pilgrimageType || draft.requestType} · {draft.pilgrims.length}{' '}
                            pèlerin(s)
                          </p>
                          <p className="text-xs text-light-on-surface-variant">
                            {formatPeriodTitle(draft.periodLabel, draft.destinationAndDates)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPilgrimageModal({
                              open: true,
                              type: draft.pilgrimageType === 'OUMRAH' ? 'OUMRAH' : 'HADJ',
                              packageId: draft.packageId,
                              draft,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-light-primary text-white text-xs font-label hover:bg-light-primary-container"
                        >
                          <span>Reprendre</span>
                          <span
                            className="material-symbols-outlined leading-none"
                            style={{ fontSize: '15px' }}
                          >
                            chevron_right
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {notifications.length > 0 && (
                <section className="rounded-xl border border-light-outline-variant bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-title text-title-md text-light-primary flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">notifications</span>
                      <span>Dernières notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-light-secondary text-white text-xs">
                          {unreadCount} nouvelle(s)
                        </span>
                      )}
                    </h2>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkNotificationsRead}
                        className="text-xs font-label text-light-primary hover:underline"
                      >
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {notifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-lg text-sm border ${
                          n.isRead
                            ? 'bg-light-surface-container-low/50 border-light-outline-variant/60 text-light-on-surface-variant'
                            : 'bg-blue-50/70 border-blue-200 text-light-on-surface'
                        }`}
                      >
                        <strong className="block text-light-primary">{n.title}</strong>
                        <span className="text-xs">{n.message}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-xl font-bold text-light-primary">
                    Demandes récentes
                  </h2>
                  {submittedDossiers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('dossiers')}
                      className="text-xs font-label text-light-primary hover:underline"
                    >
                      Voir toutes mes demandes →
                    </button>
                  )}
                </div>
                {submittedDossiers.length === 0 ? (
                  <div className="bg-white rounded-xl border border-light-outline-variant p-8 text-center space-y-4">
                    <p className="text-sm text-light-on-surface-variant">
                      Aucune demande soumise pour le moment. Commencez votre inscription Hadj ou
                      Oumrah en ligne.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Link
                        href="/hadj"
                        className="px-5 py-2.5 rounded-full bg-light-secondary text-white font-label text-sm hover:bg-light-tertiary"
                      >
                        S&apos;inscrire au Hadj
                      </Link>
                      <Link
                        href="/#devis"
                        className="px-5 py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-sm"
                      >
                        Demander un devis
                      </Link>
                    </div>
                  </div>
                ) : (
                  submittedDossiers.slice(0, 2).map(renderDossierCard)
                )}
              </section>
            </div>
          )}

          {/* ==================== TAB: MES DEMANDES ==================== */}
          {activeTab === 'dossiers' && (
            <section className="space-y-5">
              {selectedService === null ? (
                /* 4 Service Cards Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {serviceCards.map((service) => {
                    const count = dossiersByService[service.id].length;
                    const isOrange = service.accent === 'orange';
                    return (
                      <div
                        key={service.id}
                        onClick={() => setSelectedService(service.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedService(service.id);
                          }
                        }}
                        className="group rounded-xl border border-light-outline-variant bg-white p-5 hover:border-light-primary hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5">
                            <div
                              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isOrange
                                  ? 'bg-light-secondary/10 text-light-secondary group-hover:bg-light-secondary group-hover:text-white'
                                  : 'bg-light-primary/10 text-light-primary group-hover:bg-light-primary group-hover:text-white'
                              }`}
                            >
                              <span
                                className="material-symbols-outlined leading-none"
                                style={{ fontSize: '26px' }}
                              >
                                {service.icon}
                              </span>
                            </div>
                            <div>
                              <h3 className="font-title text-lg text-light-primary">
                                {service.title}
                              </h3>
                              <p className="text-xs text-light-on-surface-variant mt-0.5 leading-snug">
                                {service.subtitle}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-label shrink-0 ${
                              count > 0
                                ? isOrange
                                  ? 'bg-light-secondary/15 text-light-secondary'
                                  : 'bg-light-primary/10 text-light-primary'
                                : 'bg-light-surface-container-low text-light-on-surface-variant'
                            }`}
                          >
                            {count} demande{count > 1 ? 's' : ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/60">
                          <span className="text-xs text-light-on-surface-variant">
                            {count > 0
                              ? 'Suivi des dossiers, pièces & paiements'
                              : 'Aucune demande enregistrée'}
                          </span>
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-primary/20 bg-light-primary/5 text-light-primary font-label text-xs group-hover:bg-light-primary group-hover:text-white transition-colors">
                            <span>Consulter</span>
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '15px' }}
                            >
                              chevron_right
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Selected Service Detail View */
                (() => {
                  const activeService = serviceCards.find((s) => s.id === selectedService)!;
                  const list = dossiersByService[selectedService];
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-light-outline-variant p-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedService(null)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-primary text-white font-label text-xs hover:bg-light-primary-container transition-colors"
                          >
                            <span
                              className="material-symbols-outlined leading-none"
                              style={{ fontSize: '16px' }}
                            >
                              arrow_back
                            </span>
                            <span>Services</span>
                          </button>
                          <div className="flex items-center gap-2">
                            <span
                              className="material-symbols-outlined text-light-secondary leading-none"
                              style={{ fontSize: '22px' }}
                            >
                              {activeService.icon}
                            </span>
                            <h2 className="font-title text-lg text-light-primary">
                              {activeService.title}
                            </h2>
                            <span className="text-xs text-light-on-surface-variant">
                              ({list.length})
                            </span>
                          </div>
                        </div>

                        {activeService.actionHref ? (
                          <Link
                            href={activeService.actionHref}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-secondary text-white font-label text-xs hover:bg-light-tertiary transition-colors"
                          >
                            <span>+ {activeService.actionLabel}</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPilgrimageModal({
                                open: true,
                                type: 'OUMRAH',
                                packageId: packages[0]?.id ?? null,
                                draft: null,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-secondary text-white font-label text-xs hover:bg-light-tertiary transition-colors"
                          >
                            <span>+ {activeService.actionLabel}</span>
                          </button>
                        )}
                      </div>

                      {list.length === 0 ? (
                        <div className="bg-white rounded-xl border border-light-outline-variant p-10 text-center space-y-3">
                          <span
                            className="material-symbols-outlined text-light-on-surface-variant/40"
                            style={{ fontSize: '42px' }}
                          >
                            {activeService.icon}
                          </span>
                          <p className="text-sm text-light-on-surface-variant">
                            Vous n&apos;avez pas encore de demande dans la catégorie{' '}
                            <strong>{activeService.title}</strong>.
                          </p>
                          {activeService.actionHref ? (
                            <Link
                              href={activeService.actionHref}
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container"
                            >
                              <span>{activeService.actionLabel}</span>
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPilgrimageModal({
                                  open: true,
                                  type: 'OUMRAH',
                                  packageId: packages[0]?.id ?? null,
                                  draft: null,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container"
                            >
                              <span>{activeService.actionLabel}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        list.map(renderDossierCard)
                      )}
                    </div>
                  );
                })()
              )}
            </section>
          )}

          {/* ==================== TAB: MES BROUILLONS ==================== */}
          {activeTab === 'drafts' && (
            <section className="space-y-4">
              {draftDossiers.length === 0 ? (
                <div className="bg-white rounded-xl border border-light-outline-variant p-10 text-center space-y-3">
                  <span
                    className="material-symbols-outlined text-light-on-surface-variant/50"
                    style={{ fontSize: '42px' }}
                  >
                    drafts
                  </span>
                  <p className="text-sm text-light-on-surface-variant">
                    Aucun brouillon enregistré. Lorsque vous cliquez sur{' '}
                    <strong>« Brouillon »</strong> pendant une inscription, votre dossier apparaît
                    ici pour être repris plus tard.
                  </p>
                  <Link
                    href="/hadj"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container"
                  >
                    <span>Commencer une inscription Hadj</span>
                  </Link>
                </div>
              ) : (
                draftDossiers.map((draft) => {
                  const completedPilgrimsCount = draft.pilgrims.filter((p) =>
                    isPilgrimInfoComplete(p, draft.phone)
                  ).length;
                  const allReady =
                    draft.pilgrims.length > 0 && completedPilgrimsCount === draft.pilgrims.length;

                  return (
                  <article
                    key={draft.id}
                    className="rounded-xl border border-light-outline-variant bg-white p-5 space-y-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-light-primary">
                            {draft.reference}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-label border ${
                              allReady
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            {allReady
                              ? 'Brouillon · Prêt à soumettre'
                              : `En cours (${completedPilgrimsCount}/${draft.pilgrims.length})`}
                          </span>
                          {draft.pilgrimageType && (
                            <span className="text-xs font-label px-2 py-0.5 rounded bg-light-primary/10 text-light-primary">
                              {draft.pilgrimageType} · {draft.registrationMode}
                            </span>
                          )}
                        </div>
                        <h3 className="font-title text-lg text-light-primary mt-1">
                          {formatPeriodTitle(draft.periodLabel, draft.requestType)}
                        </h3>
                        <p className="text-xs text-light-on-surface-variant">
                          Enregistré le {draft.createdAt} · {draft.pilgrims.length} participant(s) ·
                          Total estimatif :{' '}
                          <strong className="font-mono text-light-secondary">
                            {formatFcfa(draft.totalAmount)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingDraftId === draft.id}
                          onClick={() => handleDeleteDraft(draft.id)}
                          className="px-3.5 py-2 rounded-lg border border-light-outline-variant text-xs font-label text-light-error hover:bg-light-error-container/40 disabled:opacity-50"
                        >
                          {deletingDraftId === draft.id ? 'Suppression...' : 'Supprimer'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPilgrimageModal({
                              open: true,
                              type: draft.pilgrimageType === 'OUMRAH' ? 'OUMRAH' : 'HADJ',
                              packageId: draft.packageId,
                              draft,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-white text-xs font-label hover:bg-light-primary-container"
                        >
                          <span>Reprendre le brouillon</span>
                          <span
                            className="material-symbols-outlined leading-none"
                            style={{ fontSize: '16px' }}
                          >
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                  );
                })
              )}
            </section>
          )}

          {/* ==================== TAB: PAIEMENTS ==================== */}
          {activeTab === 'payments' && (
            <section className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Montant total engagé
                  </span>
                  <p className="font-mono text-xl font-bold text-light-primary mt-1">
                    {formatFcfa(totalPaid + totalRemaining)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Total payé
                  </span>
                  <p className="font-mono text-xl font-bold text-emerald-700 mt-1">
                    {formatFcfa(totalPaid)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-light-outline-variant p-4">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Reste à payer
                  </span>
                  <p className="font-mono text-xl font-bold text-light-secondary mt-1">
                    {formatFcfa(totalRemaining)}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-light-outline-variant p-5 space-y-3">
                <h2 className="font-title text-base text-light-primary">
                  Historique des versements
                </h2>
                {submittedDossiers.every((d) => d.payments.length === 0) ? (
                  <p className="text-sm text-light-on-surface-variant">
                    Aucun versement enregistré pour le moment.
                  </p>
                ) : (
                  <div className="divide-y divide-light-outline-variant/60">
                    {submittedDossiers.flatMap((d) =>
                      d.payments.map((pay) => (
                        <div
                          key={pay.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <div>
                            <strong className="font-mono text-emerald-700">
                              +{formatFcfa(pay.amount)}
                            </strong>
                            <span className="ml-2 text-light-primary font-label">
                              {d.reference}
                            </span>
                            <span className="ml-2 text-xs text-light-on-surface-variant">
                              {pay.method}
                              {pay.reference ? ` · Réf. ${pay.reference}` : ''}
                            </span>
                          </div>
                          <span className="text-xs text-light-on-surface-variant">
                            {new Date(pay.paidAt).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ==================== TAB: NOTIFICATIONS ==================== */}
          {activeTab === 'notifications' && (
            <section className="rounded-xl border border-light-outline-variant bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-light-on-surface-variant">
                  {unreadCount} non lue(s) sur {notifications.length}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkNotificationsRead}
                    className="text-xs font-label text-light-primary hover:underline"
                  >
                    Tout marquer comme lu
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-light-on-surface-variant py-6 text-center">
                  Aucune notification pour le moment.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-lg text-sm border ${
                        n.isRead
                          ? 'bg-light-surface-container-low/50 border-light-outline-variant/60 text-light-on-surface-variant'
                          : 'bg-blue-50/70 border-blue-200 text-light-on-surface'
                      }`}
                    >
                      <strong className="block text-light-primary">{n.title}</strong>
                      <span className="text-xs">{n.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ==================== TAB: MON PROFIL ==================== */}
          {activeTab === 'profile' && (
            <section className="bg-white rounded-xl border border-light-outline-variant p-6 space-y-4 max-w-xl">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-light-outline-variant/60">
                  <span className="text-light-on-surface-variant">Nom complet</span>
                  <strong className="text-light-primary">
                    {client.fullName || 'Non renseigné'}
                  </strong>
                </div>
                <div className="flex justify-between py-2 border-b border-light-outline-variant/60">
                  <span className="text-light-on-surface-variant">Adresse e-mail</span>
                  <strong className="font-mono text-xs text-light-primary">{client.email}</strong>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-light-on-surface-variant">Téléphone / WhatsApp</span>
                  <strong className="text-light-primary">
                    {client.phone && client.phone !== 'À renseigner'
                      ? client.phone
                      : 'Non renseigné'}
                  </strong>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  href="/completer-profil"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container"
                >
                  <span>Modifier mes coordonnées</span>
                  <span
                    className="material-symbols-outlined leading-none"
                    style={{ fontSize: '17px' }}
                  >
                    edit
                  </span>
                </Link>
              </div>
            </section>
          )}
        </main>
      </div>

      {pilgrimageModal.open && (
        <PilgrimageRegistrationModal
          currentClient={client}
          packages={packages}
          initialType={pilgrimageModal.type}
          initialPackageId={pilgrimageModal.packageId}
          initialDraft={pilgrimageModal.draft ?? null}
          closeOnDraftSave
          onClose={() =>
            setPilgrimageModal({ open: false, type: 'OUMRAH', packageId: null, draft: null })
          }
          onSuccess={(savedDossier) => {
            setDossiers((prev) => {
              const exists = prev.some((d) => d.id === savedDossier.id);
              if (exists) {
                return prev.map((d) => (d.id === savedDossier.id ? savedDossier : d));
              }
              return [savedDossier, ...prev];
            });
            if (savedDossier.status === 'Brouillon') {
              setFeedback(`Brouillon ${savedDossier.reference} enregistré.`);
            }
          }}
        />
      )}
    </div>
  );
}
