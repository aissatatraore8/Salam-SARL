import { useEffect, useState, type ReactNode } from 'react';
import type { ClientDossier, GuideArticle, OmraPackage, QuoteRequestType } from '../data/salamData';

interface ModalWrapperProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

function ModalWrapper({ title, subtitle, onClose, children }: ModalWrapperProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md">
          <div className="flex flex-col gap-0.5">
            {subtitle && (
              <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
                {subtitle}
              </span>
            )}
            <h3 className="font-headline text-headline-md text-light-primary">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="p-gutter-lg">{children}</div>
      </div>
    </div>
  );
}

interface ClientSpaceModalProps {
  dossiers: ClientDossier[];
  onToggleChecklistItem: (reference: string, itemId: string) => void;
  onClose: () => void;
  onCreateNewRequest: () => void;
}

export function ClientSpaceModal({
  dossiers,
  onToggleChecklistItem,
  onClose,
  onCreateNewRequest,
}: ClientSpaceModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = dossiers.filter((d) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.reference.toLowerCase().includes(q) ||
      d.fullName.toLowerCase().includes(q) ||
      d.destinationAndDates.toLowerCase().includes(q)
    );
  });

  return (
    <ModalWrapper
      title="Mon espace client"
      subtitle="Suivi de dossiers & pièces justificatives"
      onClose={onClose}
    >
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <div className="relative flex-1">
            <span
              className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant text-title-md pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par référence (ex. SAL-2026) ou nom..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low pl-10 pr-gutter-md py-2 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateNewRequest();
            }}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Nouvelle demande</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Aucun dossier ne correspond à votre recherche.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {filtered.map((dossier) => {
              const completedCount = dossier.checklist.filter((c) => c.completed).length;
              return (
                <article
                  key={dossier.reference}
                  className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-mono text-mono-md font-semibold text-light-primary tabular-nums">
                        {dossier.reference}
                      </span>
                      <span aria-hidden="true" className="text-light-outline">
                        ·
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {dossier.createdAt}
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-light-secondary">
                      {dossier.status}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h4 className="font-title text-title-md text-light-primary">
                      {dossier.requestType} — {dossier.destinationAndDates}
                    </h4>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Titulaire : {dossier.fullName} ({dossier.email})
                    </p>
                  </div>

                  <div className="pt-gutter-xs">
                    <div className="flex items-center justify-between mb-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface uppercase">
                        Pièces à préparer
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                        {completedCount}/{dossier.checklist.length} prêtes
                      </span>
                    </div>
                    <ul className="flex flex-col gap-1.5">
                      {dossier.checklist.map((item) => (
                        <li key={item.id}>
                          <label className="flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-light-on-surface">
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() => onToggleChecklistItem(dossier.reference, item.id)}
                              className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                            />
                            <span className={item.completed ? 'line-through opacity-70' : ''}>
                              {item.label}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </ModalWrapper>
  );
}

interface OmraDetailModalProps {
  pkg: OmraPackage;
  onClose: () => void;
  onReserve: (type: QuoteRequestType, destinationAndDates: string) => void;
}

export function OmraDetailModal({ pkg, onClose, onReserve }: OmraDetailModalProps) {
  return (
    <ModalWrapper title={pkg.title} subtitle={`${pkg.badge} · ${pkg.duration}`} onClose={onClose}>
      <div className="flex flex-col gap-gutter-lg">
        <p className="font-body text-body-lg text-light-on-surface-variant">{pkg.subtitle}</p>

        <div className="flex flex-col gap-gutter-sm">
          <h4 className="font-title text-title-md text-light-primary">Déroulement du séjour</h4>
          <div className="flex flex-col gap-gutter-sm">
            {pkg.itinerary.map((step) => (
              <div
                key={step.day}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-1"
              >
                <span className="font-mono text-mono-md text-light-secondary">{step.day}</span>
                <p className="font-title text-title-md text-light-primary">{step.title}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h4 className="font-title text-title-md text-light-primary">Prestations incluses</h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
            {pkg.includedItems.map((item) => (
              <li
                key={item}
                className="flex items-center gap-gutter-xs font-body text-body-md text-light-on-surface"
              >
                <span
                  className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
          <div>
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Tarif indicatif tout compris
            </span>
            <span className="font-title text-title-lg text-light-primary tabular-nums">
              {pkg.priceLabel}
            </span>
          </div>
          <a
            href="#devis"
            onClick={() => {
              onReserve(pkg.quoteType, pkg.prefillDestination);
              onClose();
            }}
            className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change"
          >
            Demander un devis pour ce forfait
          </a>
        </div>
      </div>
    </ModalWrapper>
  );
}

interface GuideModalProps {
  guide: GuideArticle;
  onClose: () => void;
  onAskTeam: () => void;
}

export function GuideModal({ guide, onClose, onAskTeam }: GuideModalProps) {
  return (
    <ModalWrapper title={guide.title} subtitle={guide.category} onClose={onClose}>
      <div className="flex flex-col gap-gutter-lg">
        <p className="font-body text-body-lg text-light-on-surface-variant">{guide.excerpt}</p>

        {guide.sections.map((section) => (
          <div key={section.heading} className="flex flex-col gap-gutter-xs">
            <h4 className="font-title text-title-md text-light-primary">{section.heading}</h4>
            <ul className="flex flex-col gap-gutter-xs">
              {section.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-gutter-sm font-body text-body-md text-light-on-surface"
                >
                  <span
                    className="material-symbols-outlined text-title-md text-light-secondary mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    arrow_right
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md text-light-on-surface-variant">
            Besoin d&apos;une vérification de dossier ?
          </span>
          <a
            href="#devis"
            onClick={() => {
              onClose();
              onAskTeam();
            }}
            className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
          >
            Contacter un conseiller
          </a>
        </div>
      </div>
    </ModalWrapper>
  );
}

interface AdvisorContactModalProps {
  onClose: () => void;
  onPrefillFromTopic: (type: QuoteRequestType, topic: string) => void;
}

export function AdvisorContactModal({
  onClose,
  onPrefillFromTopic,
}: AdvisorContactModalProps) {
  const [selectedTopic, setSelectedTopic] = useState('Tarif billet aller-retour depuis Bamako');
  const [messageText, setMessageText] = useState(
    'Bonjour Salam SARL, je souhaite obtenir des informations et un devis pour mon prochain voyage.'
  );
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${selectedTopic} — ${messageText}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <ModalWrapper
      title="Discuter avec un conseiller Salam SARL"
      subtitle="Agence Bamako · Lun – Sam 08h30 – 18h00"
      onClose={onClose}
    >
      <div className="flex flex-col gap-gutter-md">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Préparez votre message pour nos conseillers billetterie, visas ou pèlerinages. Vous
          pouvez l&apos;envoyer directement via votre demande de devis ou copier le récapitulatif.
        </p>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
            Sujet principal
          </span>
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          >
            <option>Tarif billet aller-retour depuis Bamako</option>
            <option>Inscription Oumrah / Hadj 2027</option>
            <option>Assistance dossier Visa Schengen / Dubaï</option>
            <option>Modification de billet ou bagage supplémentaire</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
            Votre message
          </span>
          <textarea
            rows={3}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Message copié' : 'Copier le message'}</span>
          </button>

          <a
            href="#devis"
            onClick={() => {
              const type: QuoteRequestType = selectedTopic.includes('Oumrah')
                ? 'Forfait Oumrah'
                : selectedTopic.includes('Visa')
                ? 'Assistance Visa & formalités'
                : "Billet d'avion international";
              onPrefillFromTopic(type, `${selectedTopic} — ${messageText}`);
              onClose();
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change"
          >
            <span>Transmettre au formulaire de devis</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </a>
        </div>
      </div>
    </ModalWrapper>
  );
}

interface LegalModalProps {
  kind: 'mentions' | 'apdp';
  onClose: () => void;
}

export function LegalModal({ kind, onClose }: LegalModalProps) {
  const isMentions = kind === 'mentions';

  return (
    <ModalWrapper
      title={isMentions ? 'Mentions légales & Agrément' : 'Protection des données (APDP)'}
      subtitle="Salam SARL · Bamako, Mali"
      onClose={onClose}
    >
      {isMentions ? (
        <div className="flex flex-col gap-gutter-md font-body text-body-md text-light-on-surface">
          <p>
            <strong className="font-bold text-light-primary">Raison sociale :</strong> Salam SARL —
            Agence de Voyage, Billetterie Internationale et Organisation de Pèlerinages (Hadj &amp;
            Oumrah).
          </p>
          <p>
            <strong className="font-bold text-light-primary">Siège social :</strong> Bamako,
            République du Mali · Accueil du lundi au samedi de 08h30 à 18h00.
          </p>
          <p>
            <strong className="font-bold text-light-primary">Agréments :</strong> Agence agréée pour
            l&apos;émission de billets aériens internationaux et l&apos;encadrement des pèlerins au
            Hadj et à la Oumrah.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md font-body text-body-md text-light-on-surface">
          <p>
            Conformément à la réglementation malienne relative à la protection des données à
            caractère personnel (APDP), les informations saisies dans votre demande de devis sont
            strictement utilisées pour l&apos;établissement de vos propositions de voyage et le suivi
            de vos formalités.
          </p>
          <p>
            Aucune donnée n&apos;est cédée à des tiers commerciaux. Vous pouvez demander la
            modification ou la suppression de votre dossier à tout moment auprès de votre
            conseiller en agence.
          </p>
        </div>
      )}
    </ModalWrapper>
  );
}
