import { OMRA_PACKAGES, type OmraPackage, type QuoteRequestType, type SearchTabId } from '../data/salamData';
import { ResilientImage } from './ResilientImage';

interface ServicesAndPilgrimageProps {
  onSelectSearchTab: (tab: SearchTabId) => void;
  onPrefillQuote: (type: QuoteRequestType, destinationAndDates: string) => void;
  onInspectOmra: (pkg: OmraPackage) => void;
}

export function ServicesAndPilgrimage({
  onSelectSearchTab,
  onPrefillQuote,
  onInspectOmra,
}: ServicesAndPilgrimageProps) {
  return (
    <>
      <section id="services" className="pt-section max-w-7xl mx-auto px-page-margin">
        <div className="flex flex-col gap-gutter-xs max-w-2xl mb-gutter-xl">
          <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
            Nos prestations
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
            Cinq pôles dédiés à votre mobilité
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
          <a
            href="#destinations"
            className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full"
          >
            <span className="material-symbols-outlined text-headline-md text-light-secondary" aria-hidden="true">
              flight
            </span>
            <h3 className="font-title text-title-md text-light-primary">Billetterie aérienne</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Billets toutes destinations, modifications et assistance bagages.
            </p>
          </a>

          <a
            href="#pelerinages"
            className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full"
          >
            <span className="material-symbols-outlined text-headline-md text-light-secondary" aria-hidden="true">
              mosque
            </span>
            <h3 className="font-title text-title-md text-light-primary">Hadj et Oumrah</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Formules Standard, Confort et VIP avec encadrement religieux.
            </p>
          </a>

          <a
            href="#recherche"
            onClick={() => onSelectSearchTab('visa')}
            className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full"
          >
            <span className="material-symbols-outlined text-headline-md text-light-secondary" aria-hidden="true">
              badge
            </span>
            <h3 className="font-title text-title-md text-light-primary">Visas &amp; formalités</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Vérification des pièces, prise de rendez-vous et suivi de dossier.
            </p>
          </a>

          <a
            href="#recherche"
            onClick={() => onSelectSearchTab('hotel')}
            className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full"
          >
            <span className="material-symbols-outlined text-headline-md text-light-secondary" aria-hidden="true">
              hotel
            </span>
            <h3 className="font-title text-title-md text-light-primary">Hôtels &amp; transports</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Hébergements sélectionnés, bus climatisés et transferts aéroport.
            </p>
          </a>

          <a
            href="#devis"
            onClick={() => onPrefillQuote("Billet d'avion international", 'Conseil voyage personnalisé')}
            className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-sm h-full"
          >
            <span className="material-symbols-outlined text-headline-md text-light-secondary" aria-hidden="true">
              support_agent
            </span>
            <h3 className="font-title text-title-md text-light-primary">Conseil voyage</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Accompagnement personnalisé avant, pendant et après le départ.
            </p>
          </a>
        </div>
      </section>

      <section id="pelerinages" className="py-section max-w-7xl mx-auto px-page-margin">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Pèlerinages organisés
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Nos forfaits Hajj &amp; Omra tout compris
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Des séjours pensés pour votre recueillement : vols réguliers, hôtels à proximité des
              lieux saints, formalités de visa et encadrement francophone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onInspectOmra(OMRA_PACKAGES[0])}
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:text-light-secondary transition-colors duration-state-change shrink-0 whitespace-nowrap"
          >
            <span>Demander le programme détaillé</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
          {OMRA_PACKAGES.map((pkg) => (
            <article
              key={pkg.id}
              className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full"
            >
              <div>
                <div className="relative h-64 overflow-hidden">
                  <ResilientImage
                    src={pkg.imageUrl}
                    alt={pkg.imageAlt}
                    className="w-full h-full object-cover"
                    fallbackIcon="mosque"
                    fallbackLabel={pkg.title}
                  />
                  <span
                    className={`absolute top-4 left-4 px-gutter-md py-1 rounded-full font-label text-label-sm ${
                      pkg.badgeVariant === 'primary'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-secondary text-light-on-secondary'
                    }`}
                  >
                    {pkg.badge}
                  </span>
                </div>

                <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                  <header className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-lg text-light-primary">{pkg.title}</h3>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                        {pkg.duration}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {pkg.subtitle}
                    </p>
                  </header>

                  <ul className="flex flex-col gap-gutter-xs pt-gutter-xs text-body-md text-light-on-surface">
                    {pkg.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <footer className="px-gutter-lg pb-gutter-lg pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant bg-light-surface-container-low/50">
                <div className="flex flex-col">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    À partir de
                  </span>
                  <span className="font-title text-title-lg text-light-primary tabular-nums">
                    {pkg.priceLabel}
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => onInspectOmra(pkg)}
                    className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap"
                  >
                    Programme
                  </button>
                  <a
                    href="#devis"
                    onClick={() => onPrefillQuote(pkg.quoteType, pkg.prefillDestination)}
                    className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                  >
                    Réserver / Devis
                  </a>
                </div>
              </footer>
            </article>
          ))}
        </div>

        <div className="mt-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                event_available
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-title text-title-lg text-light-primary">
                Pré-inscriptions Hajj 2027 ouvertes
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Anticipez votre dossier administratif et réservez votre place dans nos contingents
                encadrés.
              </p>
            </div>
          </div>
          <a
            href="#devis"
            onClick={() =>
              onPrefillQuote('Pré-inscription Hadj 2027', 'Pré-inscription Hadj 2027 — Contingent encadré')
            }
            className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change shrink-0 whitespace-nowrap"
          >
            Ouvrir un dossier Hajj
          </a>
        </div>
      </section>
    </>
  );
}
