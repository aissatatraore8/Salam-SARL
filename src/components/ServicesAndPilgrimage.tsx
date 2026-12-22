import Link from 'next/link';
import { OMRA_PACKAGES, type OmraPackage, type QuoteRequestType, type SearchTabId } from '../data/salamData';
import { ResilientImage } from './ResilientImage';

interface ServicesAndPilgrimageProps {
  packages?: OmraPackage[];
  showPilgrimage?: boolean;
  onSelectSearchTab: (tab: SearchTabId) => void;
  onPrefillQuote: (type: QuoteRequestType, destinationAndDates: string) => void;
  onInspectOmra: (pkg: OmraPackage) => void;
  onStartPilgrimageRegistration: (type: 'HADJ' | 'OUMRAH', packageId?: string | null) => void;
}

export function ServicesAndPilgrimage({
  packages = OMRA_PACKAGES,
  showPilgrimage = true,
  onSelectSearchTab,
  onPrefillQuote,
  onInspectOmra,
  onStartPilgrimageRegistration,
}: ServicesAndPilgrimageProps) {
  return (
    <>
      <section id="services" className="pt-section w-full px-4 sm:px-6 lg:px-10">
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

      {showPilgrimage && (
      <section id="pelerinages" className="py-section w-full px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Pèlerinages organisés
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Hadj &amp; Oumrah — Deux parcours dédiés
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Le Hadj et la Oumrah obéissent à des calendriers et des formalités distincts.
              Choisissez votre pèlerinage pour démarrer votre inscription individuelle ou familiale.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
          {/* CARTE 1 : HADJ */}
          <article className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="relative h-64 overflow-hidden">
                <ResilientImage
                  src="/images/hadj-makkah.jpg"
                  alt="Esplanade de Masjid al-Haram et la Kaaba à La Mecque — Hadj"
                  className="w-full h-full object-cover"
                  fallbackIcon="mosque"
                  fallbackLabel="Hadj — Grand Pèlerinage"
                />
                <span className="absolute top-4 left-4 px-gutter-md py-1 rounded-full font-label text-label-sm bg-light-primary text-light-on-primary">
                  Contingent officiel 2027
                </span>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                <header className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h3 className="font-title text-title-lg text-light-primary">
                      Hadj — Grand Pèlerinage
                    </h3>
                    <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                      Dhu al-Hijjah 1448
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Parcours officiel encadré : Médine, La Mecque, Mina, Arafat et Muzdalifah
                  </p>
                </header>

                <ul className="flex flex-col gap-gutter-xs pt-gutter-xs text-body-md text-light-on-surface">
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Quota agréé, vol aller-retour, visa Hadj et assurance inclus</span>
                  </li>
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Hôtels sélectionnés + campements climatisés à Mina et Arafat</span>
                  </li>
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Dossier individuel ou familial, suivi des vaccins et paiement échelonné</span>
                  </li>
                </ul>
              </div>
            </div>

            <footer className="px-gutter-lg pb-gutter-lg pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant bg-light-surface-container-low/50">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Contingent encadré
                </span>
                <span className="font-title text-title-lg text-light-primary tabular-nums">
                  Dès 3 600 000 FCFA
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <Link
                  href="/hadj"
                  className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap"
                >
                  Découvrir &amp; S&apos;inscrire au Hadj
                </Link>
              </div>
            </footer>
          </article>

          {/* CARTE 2 : OUMRAH */}
          <article className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant overflow-hidden shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="relative h-64 overflow-hidden">
                <ResilientImage
                  src="/images/omra-medina.jpg"
                  alt="Mosquée du Prophète à Médine — Oumrah"
                  className="w-full h-full object-cover"
                  fallbackIcon="mosque"
                  fallbackLabel="Oumrah — Petit Pèlerinage"
                />
                <span className="absolute top-4 left-4 px-gutter-md py-1 rounded-full font-label text-label-sm bg-light-secondary text-light-on-secondary">
                  Toute l&apos;année &amp; Ramadan
                </span>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-sm">
                <header className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <h3 className="font-title text-title-lg text-light-primary">
                      Oumrah — Petit Pèlerinage
                    </h3>
                    <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                      10 à 14 jours
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Formules flexibles ({packages.map((p) => p.title.split('—')[0].trim()).join(', ')})
                  </p>
                </header>

                <ul className="flex flex-col gap-gutter-xs pt-gutter-xs text-body-md text-light-on-surface">
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Choix de la formule (Confort 5★, Famille 4★ ou Spécial Ramadan)</span>
                  </li>
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Billet aller-retour, visa Oumrah, transferts climatisés et Ziyarat</span>
                  </li>
                  <li className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-light-secondary shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>Inscription individuelle ou familiale à distance avec suivi de dossier</span>
                  </li>
                </ul>
              </div>
            </div>

            <footer className="px-gutter-lg pb-gutter-lg pt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant bg-light-surface-container-low/50">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  À partir de
                </span>
                <span className="font-title text-title-lg text-light-primary tabular-nums">
                  {packages[1]?.priceLabel || packages[0]?.priceLabel || '1 150 000 FCFA'}
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm">
                {packages[0] && (
                  <button
                    type="button"
                    onClick={() => onInspectOmra(packages[0])}
                    className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap"
                  >
                    Programme
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onStartPilgrimageRegistration('OUMRAH', packages[0]?.id ?? null)}
                  className="inline-flex items-center justify-center px-gutter-lg py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                >
                  S&apos;inscrire à l&apos;Oumrah
                </button>
              </div>
            </footer>
          </article>
        </div>
      </section>
      )}
    </>
  );
}
