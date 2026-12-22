'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { SalamLogo } from '@/components/SalamLogo';
import type { SafeClient } from '@/lib/clientAuth';
import {
  DOCUMENT_STATUS_LABELS,
  DOCUMENT_TYPES,
  formatFcfa,
  getStatusBadgeClass,
  type FullDossierDTO,
  type NotificationDTO,
} from '@/lib/pilgrimage';

interface ClientSpaceFullModalProps {
  initialClient: SafeClient | null;
  initialDossiers: FullDossierDTO[];
  initialAuthMode?: 'login' | 'register';
  promptMessage?: string | null;
  onClose: () => void;
  onCreateNewRequest: () => void;
  onStartPilgrimageRegistration: () => void;
  onSessionUpdated: (client: SafeClient | null, dossiers: FullDossierDTO[]) => void;
  onAuthenticated?: (client: SafeClient) => void;
}

export function ClientSpaceFullModal({
  initialClient,
  initialDossiers,
  initialAuthMode = 'login',
  promptMessage = null,
  onClose,
  onCreateNewRequest,
  onStartPilgrimageRegistration,
  onSessionUpdated,
  onAuthenticated,
}: ClientSpaceFullModalProps) {
  const [client, setClient] = useState<SafeClient | null>(initialClient);
  const [dossiers, setDossiers] = useState<FullDossierDTO[]>(initialDossiers);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(false);

  // Auth mode: login vs register
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialAuthMode);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [facebookLoading, setFacebookLoading] = useState(false);

  // Upload state
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadDocTypeByPilgrim, setUploadDocTypeByPilgrim] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchClientData = async (): Promise<SafeClient | null> => {
    setLoading(true);
    try {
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
        onSessionUpdated(data.client, data.dossiers);
        return data.client;
      }
      setClient(null);
      setDossiers([]);
      setNotifications([]);
      onSessionUpdated(null, []);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (client) {
      fetchClientData();
    }
  }, []);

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
      const loaded = await fetchClientData();
      if (loaded && onAuthenticated) {
        onAuthenticated(loaded);
      }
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
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
        }),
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
            "La connexion Google n'est pas encore configurée. Utilisez le formulaire ci-dessous."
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
    onSessionUpdated(null, []);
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
      await fetchClientData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Erreur lors de l'envoi.");
    } finally {
      setUploadingKey(null);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mon espace client Salam SARL"
      onClick={onClose}
    >
      <div
        className={`relative w-full ${
          client ? 'max-w-4xl' : 'max-w-md'
        } max-h-[92vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (only shown when authenticated; on login/register we use the clean admin-style card) */}
        {client ? (
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4">
            <div>
              <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
                Espace personnel sécurisé
              </span>
              <h3 className="font-headline text-headline-md text-light-primary">
                Bonjour, {client.fullName}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-full border border-light-outline-variant text-xs font-label text-light-on-surface-variant hover:text-light-error"
              >
                Déconnexion
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute right-4 top-4 p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        )}

        <div className={client ? 'p-6 space-y-6' : 'p-6'}>
          {/* NOT LOGGED IN: Admin-style Login / Register Card */}
          {!client ? (
            <div>
              <div className="flex flex-col items-center text-center gap-2 mb-4">
                <SalamLogo />
                <h3 className="font-headline text-headline-md text-light-primary leading-tight">
                  {authMode === 'login' ? 'Connexion Salam SARL' : 'Créer un compte client'}
                </h3>
              </div>

              {promptMessage && (
                <div className="mb-4 p-3 rounded-md bg-blue-50 border border-blue-200 text-xs text-light-primary">
                  {promptMessage}
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-md bg-light-error-container border border-light-error text-light-on-error-container text-body-md"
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

                  <div className="mt-3 pt-4 border-t border-light-outline-variant text-center text-body-md text-light-on-surface-variant">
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
                      <span className="font-label text-xs text-light-on-surface">
                        Adresse e-mail
                      </span>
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

                  {/* Continue with Google & Facebook (empilés, même style blanc) */}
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
                      <span>{googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}</span>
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
            </div>
          ) : (
            <>
              {/* Action bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-body-md text-light-on-surface-variant">
                  <strong>{dossiers.length}</strong> demande(s) ·{' '}
                  <span className="font-mono text-xs">{client.email}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartPilgrimageRegistration();
                    }}
                    className="px-4 py-2 rounded-full bg-light-secondary text-white font-label text-sm hover:bg-light-tertiary"
                  >
                    + Inscription Hadj / Oumrah
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCreateNewRequest();
                    }}
                    className="px-4 py-2 rounded-full border border-light-outline-variant text-light-primary font-label text-sm"
                  >
                    + Autre devis
                  </button>
                </div>
              </div>

              {feedback && (
                <div className="p-3 rounded-lg bg-light-primary text-white text-sm font-label">
                  {feedback}
                </div>
              )}

              {/* Notifications */}
              {notifications.length > 0 && (
                <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-title text-title-md text-light-primary flex items-center gap-2">
                      <span className="material-symbols-outlined text-[20px]">notifications</span>
                      <span>Notifications de l&apos;agence</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-light-secondary text-white text-xs">
                          {unreadCount} nouvelle(s)
                        </span>
                      )}
                    </h4>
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
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg text-sm border ${
                          n.isRead
                            ? 'bg-white border-light-outline-variant/60 text-light-on-surface-variant'
                            : 'bg-blue-50/70 border-blue-200 text-light-on-surface'
                        }`}
                      >
                        <strong className="block text-light-primary">{n.title}</strong>
                        <span>{n.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dossiers list */}
              {dossiers.length === 0 ? (
                <div className="p-8 rounded-xl border border-light-outline-variant text-center text-light-on-surface-variant">
                  Aucune demande enregistrée pour le moment. Utilisez les boutons ci-dessus pour
                  lancer votre première demande.
                </div>
              ) : (
                <div className="space-y-6">
                  {dossiers.map((dossier) => (
                    <article
                      key={dossier.id}
                      className="rounded-xl border border-light-outline-variant bg-white p-5 space-y-5 shadow-sm"
                    >
                      {/* Top bar */}
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-light-primary">
                              {dossier.reference}
                            </span>
                            {dossier.pilgrimageType && (
                              <span className="text-xs font-label px-2 py-0.5 rounded bg-light-primary/10 text-light-primary">
                                {dossier.pilgrimageType} · {dossier.registrationMode}
                              </span>
                            )}
                            <span className="text-xs text-light-on-surface-variant">
                              Soumise le {dossier.createdAt}
                            </span>
                          </div>
                          <h4 className="font-title text-title-lg text-light-primary mt-1">
                            {dossier.packageTitle || dossier.requestType}
                          </h4>
                          <p className="text-sm text-light-on-surface-variant">
                            {dossier.periodLabel || dossier.destinationAndDates} · Responsable :{' '}
                            <strong>{dossier.fullName}</strong>
                          </p>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-label border ${getStatusBadgeClass(
                            dossier.status
                          )}`}
                        >
                          {dossier.status}
                        </span>
                      </div>

                      {/* Agency note */}
                      {dossier.adminNote && (
                        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-sm">
                          <strong className="block font-label">Message de votre conseiller :</strong>
                          <span>{dossier.adminNote}</span>
                        </div>
                      )}

                      {/* Payments summary */}
                      {(dossier.totalAmount > 0 || dossier.payments.length > 0) && (
                        <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant space-y-3">
                          <h5 className="font-label text-sm uppercase text-light-primary">
                            Suivi des paiements
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
                              <span className="text-xs text-light-on-surface-variant block">
                                Montant total
                              </span>
                              <strong className="text-light-primary font-mono">
                                {formatFcfa(dossier.totalAmount)}
                              </strong>
                            </div>
                            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
                              <span className="text-xs text-light-on-surface-variant block">
                                Déjà payé
                              </span>
                              <strong className="text-emerald-700 font-mono">
                                {formatFcfa(dossier.paidAmount)}
                              </strong>
                            </div>
                            <div className="p-3 rounded-lg bg-white border border-light-outline-variant">
                              <span className="text-xs text-light-on-surface-variant block">
                                Reste à payer
                              </span>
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

                      {/* Individual Pilgrim Dossiers */}
                      {dossier.pilgrims.length > 0 && (
                        <div className="space-y-4">
                          <h5 className="font-label text-sm uppercase text-light-primary">
                            Pèlerins inscrits ({dossier.pilgrims.length}) — Dossiers individuels
                          </h5>
                          {dossier.pilgrims.map((pilgrim) => (
                            <div
                              key={pilgrim.id}
                              className="rounded-xl border border-light-outline-variant bg-light-surface-container-low/40 p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="font-mono text-xs text-light-primary font-semibold">
                                    {pilgrim.reference}
                                  </span>
                                  <h6 className="font-title text-title-md text-light-primary">
                                    {pilgrim.firstName} {pilgrim.lastName}{' '}
                                    <span className="font-body text-xs text-light-on-surface-variant">
                                      ({pilgrim.relationship} · Chambre {pilgrim.roomPreference})
                                    </span>
                                  </h6>
                                </div>
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-label border ${getStatusBadgeClass(
                                    pilgrim.status
                                  )}`}
                                >
                                  {pilgrim.status}
                                </span>
                              </div>

                              {pilgrim.adminComment && (
                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                                  <strong>Demande de l&apos;agence :</strong> {pilgrim.adminComment}
                                </div>
                              )}

                              {/* Pilgrim's documents */}
                              <div className="space-y-2">
                                <p className="text-xs font-label uppercase text-light-on-surface-variant">
                                  Documents ({pilgrim.documents.length})
                                </p>
                                {pilgrim.documents.length === 0 ? (
                                  <p className="text-xs text-light-on-surface-variant italic">
                                    Aucun document encore transmis pour ce pèlerin.
                                  </p>
                                ) : (
                                  <div className="space-y-1.5">
                                    {pilgrim.documents.map((doc) => (
                                      <div
                                        key={doc.id}
                                        className="p-2.5 rounded-lg bg-white border border-light-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs"
                                      >
                                        <div className="space-y-0.5">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <strong className="text-light-primary">{doc.label}</strong>
                                            <span
                                              className={`px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                                                doc.status
                                              )}`}
                                            >
                                              {DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status}
                                            </span>
                                          </div>
                                          <p className="text-light-on-surface-variant font-mono">
                                            {doc.fileName}
                                          </p>
                                          {doc.reviewNote && (
                                            <p className="text-amber-900 font-semibold">
                                              Correction demandée : {doc.reviewNote}
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-2">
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

                                {/* Add missing document for this pilgrim */}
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
                                      ? 'Téléversement...'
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
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
