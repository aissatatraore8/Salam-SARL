'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { QuoteRequestType } from '../data/salamData';
import type { SafeClient } from '@/lib/clientAuth';
import { SalamLogo } from './SalamLogo';

interface QuoteAndFooterProps {
  currentClient: SafeClient | null;
  prefillType: QuoteRequestType;
  prefillDestination: string;
  prefillTrigger: number;
  onSubmitQuote: (payload: {
    fullName: string;
    email: string;
    requestType: QuoteRequestType;
    destinationAndDates: string;
  }) => Promise<string> | string;
  onRequireAuth: (mode: 'login' | 'register', message: string) => void;
  onOpenClientSpace: () => void;
  onOpenLegal: (kind: 'mentions' | 'apdp') => void;
  onOpenAdvisor: () => void;
}

const REQUEST_TYPES: QuoteRequestType[] = [
  "Billet d'avion international",
  'Forfait Oumrah',
  'Pré-inscription Hadj 2027',
  'Assistance Visa & formalités',
  'Hôtel & transport / Groupe',
];

export function QuoteAndFooter({
  currentClient,
  prefillType,
  prefillDestination,
  prefillTrigger,
  onSubmitQuote,
  onRequireAuth,
  onOpenClientSpace,
  onOpenLegal,
  onOpenAdvisor,
}: QuoteAndFooterProps) {
  const [fullName, setFullName] = useState(currentClient?.fullName ?? '');
  const [email, setEmail] = useState(currentClient?.email ?? '');
  const [requestType, setRequestType] = useState<QuoteRequestType>(prefillType);
  const [destinationAndDates, setDestinationAndDates] = useState(prefillDestination);
  const [createdReference, setCreatedReference] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (currentClient) {
      setFullName(currentClient.fullName);
      setEmail(currentClient.email);
    } else {
      setFullName('');
      setEmail('');
    }
  }, [currentClient]);

  useEffect(() => {
    if (prefillTrigger > 0) {
      setRequestType(prefillType);
      setDestinationAndDates(prefillDestination);
      setCreatedReference(null);
      setFormError(null);
    }
  }, [prefillType, prefillDestination, prefillTrigger]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!currentClient) {
      onRequireAuth(
        'login',
        'Connectez-vous ou créez votre compte client Salam SARL pour envoyer votre demande.'
      );
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedDest = destinationAndDates.trim() || 'À préciser avec le conseiller';

    if (trimmedName.length < 2) {
      setFormError('Veuillez renseigner votre nom complet.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const reference = await onSubmitQuote({
        fullName: trimmedName,
        email: trimmedEmail,
        requestType,
        destinationAndDates: trimmedDest,
      });

      setCreatedReference(reference);
      setFullName('');
      setEmail('');
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors de l'envoi de votre demande."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section id="devis" className="pb-section w-full px-4 sm:px-6 lg:px-10">
        <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant shadow-sm p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Devis gratuit sous 24h
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Un projet de voyage ? Parlons-en
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Indiquez votre destination, vos dates ou le forfait Hadj / Oumrah qui vous intéresse.
              Votre demande crée un dossier suivi par un conseiller Salam SARL.
            </p>
          </div>

          {!currentClient ? (
            <div className="lg:col-span-7 rounded-xl border border-light-outline-variant bg-light-surface-container-low p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-3xl text-light-primary shrink-0"
                  aria-hidden="true"
                >
                  lock_person
                </span>
                <div>
                  <h3 className="font-title text-title-md text-light-primary">
                    Compte client requis pour soumettre une demande
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                    Pour effectuer une demande (billet d&apos;avion, visa, hôtel, Hadj ou Oumrah) et
                    suivre votre dossier en toute confidentialité, connectez-vous ou inscrivez-vous
                    comme client Salam SARL.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onRequireAuth(
                      'login',
                      'Connectez-vous à votre compte client Salam SARL pour soumettre votre demande.'
                    )
                  }
                  className="px-6 py-2.5 rounded-full bg-light-primary text-white font-label text-label-lg hover:bg-light-primary-container transition-colors"
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRequireAuth(
                      'register',
                      'Créez votre compte client Salam SARL en 30 secondes pour envoyer vos demandes.'
                    )
                  }
                  className="px-6 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary transition-colors"
                >
                  Créer un compte client
                </button>
              </div>
            </div>
          ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
          >
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">Nom complet</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex. Moussa Traoré"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">Adresse e-mail</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Type de demande
              </span>
              <select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as QuoteRequestType)}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              >
                {REQUEST_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Destination &amp; dates souhaitées
              </span>
              <input
                type="text"
                value={destinationAndDates}
                onChange={(e) => setDestinationAndDates(e.target.value)}
                placeholder="Ex. Djeddah, février 2027"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Réponse personnalisée sous 24 heures ouvrées.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary disabled:opacity-60 transition-colors duration-state-change whitespace-nowrap"
              >
                <span>{isSubmitting ? 'Enregistrement...' : 'Envoyer ma demande'}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  send
                </span>
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="sm:col-span-2 p-gutter-md rounded-md bg-light-error-container border border-light-error text-light-on-error-container font-body text-body-md"
              >
                {formError}
              </div>
            )}

            {createdReference && (
              <div
                id="quote-confirmation"
                role="status"
                className="sm:col-span-2 p-gutter-md rounded-md bg-light-surface-container-low border border-light-primary text-light-primary font-body text-body-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
              >
                <span>
                  Merci ! Votre demande (Réf. provisoire{' '}
                  <strong className="font-mono">{createdReference}</strong>) a bien été enregistrée.
                  Un conseiller Salam SARL vous répondra sous 24h ouvrées.
                </span>
                <button
                  type="button"
                  onClick={onOpenClientSpace}
                  className="font-label text-label-lg text-light-secondary hover:underline shrink-0 whitespace-nowrap text-left"
                >
                  Suivre dans Mon espace →
                </button>
              </div>
            )}
          </form>
          )}
        </div>
      </section>

      <footer className="bg-light-primary text-light-on-primary border-t border-light-primary-container">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-start">
          <div className="md:col-span-4 flex flex-col gap-gutter-xs">
            <SalamLogo variant="footer" />
            <p className="font-body text-body-md text-light-on-primary/85 text-pretty">
              Agence de voyage malienne agréée — Billetterie internationale, Hadj &amp; Oumrah,
              Visas et Hôtels.
            </p>
            <p className="font-body text-body-md text-light-on-primary/70">
              Lun – Sam · 08h30 – 18h00 · Bamako, Mali
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary/70 uppercase tracking-wider">
              Nos services
            </span>
            <a
              href="#recherche"
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary"
            >
              Billetterie aérienne
            </a>
            <a
              href="#pelerinages"
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary"
            >
              Hadj &amp; Oumrah
            </a>
            <a
              href="#destinations"
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary"
            >
              Destinations populaires
            </a>
            <a
              href="#blog"
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary"
            >
              Guides &amp; FAQ
            </a>
          </div>

          <div className="md:col-span-3 flex flex-col gap-gutter-xs items-start">
            <span className="font-label text-label-sm text-light-on-primary/70 uppercase tracking-wider">
              Plateforme &amp; Légal
            </span>
            <button
              type="button"
              onClick={onOpenClientSpace}
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary text-left"
            >
              Mon espace client
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('mentions')}
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary text-left"
            >
              Mentions légales &amp; Agrément
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('apdp')}
              className="font-body text-body-md text-light-on-primary/90 hover:text-light-on-primary text-left"
            >
              Confidentialité (APDP)
            </button>
          </div>

          <div className="md:col-span-2 md:text-right flex flex-col gap-gutter-xs">
            <span className="font-body text-body-md text-light-on-primary/70">
              © 2026 Salam SARL.
            </span>
            <span className="font-body text-body-md text-light-on-primary/70">
              Tous droits réservés.
            </span>
          </div>
        </div>
      </footer>

      <button
        type="button"
        onClick={onOpenAdvisor}
        aria-label="Contacter Salam SARL sur WhatsApp"
        className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-gutter-sm px-gutter-md py-3 rounded-full bg-light-primary text-light-on-primary shadow-lg border border-light-on-primary/20 hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
          chat
        </span>
        <span className="hidden sm:inline font-label text-label-lg">
          Discuter avec un conseiller
        </span>
      </button>
    </>
  );
}
