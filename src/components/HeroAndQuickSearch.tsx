import { useState, type FormEvent } from 'react';
import { HERO_IMAGE, type QuoteRequestType, type SearchTabId } from '../data/salamData';
import { ResilientImage } from './ResilientImage';

interface HeroAndQuickSearchProps {
  activeTab: SearchTabId;
  onTabChange: (tab: SearchTabId) => void;
  onPrefillQuote: (type: QuoteRequestType, destinationAndDates: string) => void;
}

const TABS: { id: SearchTabId; icon: string; label: string }[] = [
  { id: 'vols', icon: 'flight', label: 'Billet' },
  { id: 'visa', icon: 'badge', label: 'Visa' },
  { id: 'omra', icon: 'mosque', label: 'Hadj & Oumrah' },
  { id: 'hotel', icon: 'hotel', label: 'Hôtel & Transport' },
];

export function HeroAndQuickSearch({
  activeTab,
  onTabChange,
  onPrefillQuote,
}: HeroAndQuickSearchProps) {
  // Billet state
  const [departure, setDeparture] = useState('Bamako (BKO)');
  const [flightDestination, setFlightDestination] = useState('');
  const [flightDate, setFlightDate] = useState('2027-01-15');
  const [passengers, setPassengers] = useState('1 Adulte — Économique');

  // Visa state
  const [visaCountry, setVisaCountry] = useState('Espace Schengen (France, Belgique...)');
  const [visaReason, setVisaReason] = useState('Tourisme / Visite familiale');
  const [visaDate, setVisaDate] = useState('2027-02-10');

  // Hadj & Oumrah state
  const [omraFormula, setOmraFormula] = useState('Oumrah Standard (10 jours)');
  const [omraMonth, setOmraMonth] = useState('Janvier 2027');
  const [pilgrimsCount, setPilgrimsCount] = useState('1 Pèlerin (Chambre quadruple)');

  // Hôtel & Transport state
  const [hotelNeed, setHotelNeed] = useState('');
  const [hotelDate, setHotelDate] = useState('2027-02-01');
  const [hotelCategory, setHotelCategory] = useState('Hôtel 4★ / 5★');

  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleSearchSubmit = (e: FormEvent, mode: SearchTabId) => {
    e.preventDefault();

    if (mode === 'vols') {
      const destLabel = flightDestination.trim() || 'Destination à préciser';
      setFeedbackMessage(
        `Votre demande de billet (${departure} → ${destLabel}, ${flightDate}, ${passengers}) est préremplie. Finalisez vos coordonnées ci-dessous pour recevoir nos propositions de vols.`
      );
      onPrefillQuote(
        "Billet d'avion international",
        `${departure} → ${destLabel} · ${flightDate} (${passengers})`
      );
      return;
    }

    if (mode === 'visa') {
      setFeedbackMessage(
        `Nous avons enregistré votre besoin de visa (${visaCountry} — ${visaReason}). Un conseiller vérifiera la liste des pièces requises avec vous.`
      );
      onPrefillQuote(
        'Assistance Visa & formalités',
        `Visa ${visaCountry} · ${visaReason} (prévu le ${visaDate})`
      );
      return;
    }

    if (mode === 'omra') {
      const isHadj = omraFormula.toLowerCase().includes('hadj');
      setFeedbackMessage(
        `Plusieurs départs Hadj & Oumrah sont disponibles (${omraFormula}, ${omraMonth}). Consultez les forfaits ci-dessous ou finalisez votre dossier.`
      );
      onPrefillQuote(
        isHadj ? 'Pré-inscription Hadj 2027' : 'Forfait Oumrah',
        `${omraFormula} · ${omraMonth} (${pilgrimsCount})`
      );
      return;
    }

    const needLabel = hotelNeed.trim() || 'La Mecque / Médine';
    setFeedbackMessage(
      `Votre demande d'hébergement ou de transport (${needLabel} · ${hotelCategory}) est prête. Confirmez vos coordonnées ci-dessous.`
    );
    onPrefillQuote(
      'Hôtel & transport / Groupe',
      `${needLabel} · ${hotelCategory} (Arrivée ${hotelDate})`
    );
  };

  return (
    <>
      <section className="bg-light-primary text-light-on-primary pt-gutter-xl pb-24">
        <div className="max-w-7xl mx-auto px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-1.5 rounded-full bg-light-primary-container border border-light-on-primary-container/30">
              <span
                className="material-symbols-outlined text-title-md text-light-on-primary-container"
                aria-hidden="true"
              >
                verified
              </span>
              <span className="font-label text-label-sm text-light-on-primary uppercase tracking-wider">
                Billetterie internationale &amp; Pèlerinages
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-primary text-balance">
              Voyagez l&apos;esprit serein, vers chaque horizon
            </h1>

            <p className="font-body text-body-lg text-light-on-primary/90 max-w-prose text-pretty">
              Avec Salam SARL, réservez vos vols internationaux au meilleur tarif et préparez votre
              Hajj ou votre Omra avec un accompagnement complet, de la demande de visa jusqu&apos;au
              retour.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <a
                href="#recherche"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <span>Demander un billet</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
              <a
                href="#pelerinages"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-full border border-light-on-primary/40 text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  mosque
                </span>
                <span>Voir les offres Hadj et Oumrah</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-light-on-primary/15 shadow-lg">
              <ResilientImage
                src={HERO_IMAGE.url}
                alt={HERO_IMAGE.alt}
                className="w-full h-72 lg:h-96 object-cover"
                fallbackIcon="flight_takeoff"
                fallbackLabel="Salam SARL — Billetterie Internationale"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="recherche" className="-mt-14 relative z-20 max-w-7xl mx-auto px-page-margin">
        <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant shadow-md p-gutter-lg lg:p-gutter-xl">
          <div>
            <div
              role="tablist"
              aria-label="Demande rapide par service"
              className="flex flex-wrap items-center gap-gutter-sm border-b border-light-outline-variant pb-gutter-md"
            >
              {TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => {
                      onTabChange(tab.id);
                      setFeedbackMessage(null);
                    }}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-full font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'vols' && (
              <div role="tabpanel" id="panel-vols" aria-labelledby="tab-vols" className="pt-gutter-lg">
                <form
                  onSubmit={(e) => handleSearchSubmit(e, 'vols')}
                  className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
                >
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Départ
                    </span>
                    <div className="relative flex items-center">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined absolute left-3 text-light-primary text-title-lg pointer-events-none"
                      >
                        flight_takeoff
                      </span>
                      <input
                        type="text"
                        value={departure}
                        onChange={(e) => setDeparture(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low pl-10 pr-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                      />
                    </div>
                  </label>

                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Destination
                    </span>
                    <div className="relative flex items-center">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined absolute left-3 text-light-primary text-title-lg pointer-events-none"
                      >
                        flight_land
                      </span>
                      <input
                        type="text"
                        value={flightDestination}
                        onChange={(e) => setFlightDestination(e.target.value)}
                        placeholder="Djeddah, Paris, Istanbul, Dubaï..."
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low pl-10 pr-gutter-md py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                      />
                    </div>
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Date de départ
                    </span>
                    <input
                      type="date"
                      value={flightDate}
                      onChange={(e) => setFlightDate(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Passagers
                    </span>
                    <select
                      value={passengers}
                      onChange={(e) => setPassengers(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>1 Adulte — Économique</option>
                      <option>2 Adultes — Économique</option>
                      <option>Famille (2 Ad. + 2 Enf.)</option>
                      <option>1 Adulte — Affaires</option>
                    </select>
                  </label>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        send
                      </span>
                      <span>Continuer</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'visa' && (
              <div role="tabpanel" id="panel-visa" aria-labelledby="tab-visa" className="pt-gutter-lg">
                <form
                  onSubmit={(e) => handleSearchSubmit(e, 'visa')}
                  className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
                >
                  <label className="md:col-span-4 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Pays de destination
                    </span>
                    <select
                      value={visaCountry}
                      onChange={(e) => setVisaCountry(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>Espace Schengen (France, Belgique...)</option>
                      <option>Arabie Saoudite (Oumrah / Tourisme)</option>
                      <option>Émirats Arabes Unis (Dubaï)</option>
                      <option>Turquie / Maroc / États-Unis</option>
                    </select>
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Motif du voyage
                    </span>
                    <select
                      value={visaReason}
                      onChange={(e) => setVisaReason(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>Tourisme / Visite familiale</option>
                      <option>Affaires</option>
                      <option>Études</option>
                      <option>Pèlerinage Oumrah</option>
                    </select>
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Date prévue
                    </span>
                    <input
                      type="date"
                      value={visaDate}
                      onChange={(e) => setVisaDate(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                    >
                      <span>Vérifier</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'omra' && (
              <div role="tabpanel" id="panel-omra" aria-labelledby="tab-omra" className="pt-gutter-lg">
                <form
                  onSubmit={(e) => handleSearchSubmit(e, 'omra')}
                  className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
                >
                  <label className="md:col-span-4 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Formule
                    </span>
                    <select
                      value={omraFormula}
                      onChange={(e) => setOmraFormula(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>Oumrah Standard (10 jours)</option>
                      <option>Oumrah Confort 5★ (14 jours)</option>
                      <option>Oumrah Ramadan — Derniers 10 jours</option>
                      <option>Pré-inscription Hadj 2027</option>
                    </select>
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Mois de départ
                    </span>
                    <select
                      value={omraMonth}
                      onChange={(e) => setOmraMonth(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>Janvier 2027</option>
                      <option>Février 2027 (Ramadan)</option>
                      <option>Mars 2027</option>
                      <option>Juin 2027 (Hadj)</option>
                    </select>
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Nombre de pèlerins
                    </span>
                    <select
                      value={pilgrimsCount}
                      onChange={(e) => setPilgrimsCount(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>1 Pèlerin (Chambre quadruple)</option>
                      <option>2 Pèlerins (Chambre double)</option>
                      <option>Groupe familial (4+ personnes)</option>
                    </select>
                  </label>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                    >
                      <span>Voir les offres</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'hotel' && (
              <div
                role="tabpanel"
                id="panel-hotel"
                aria-labelledby="tab-hotel"
                className="pt-gutter-lg"
              >
                <form
                  onSubmit={(e) => handleSearchSubmit(e, 'hotel')}
                  className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end"
                >
                  <label className="md:col-span-4 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Ville ou besoin
                    </span>
                    <input
                      type="text"
                      value={hotelNeed}
                      onChange={(e) => setHotelNeed(e.target.value)}
                      placeholder="La Mecque, Médine, Dubaï, transfert aéroport..."
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Arrivée
                    </span>
                    <input
                      type="date"
                      value={hotelDate}
                      onChange={(e) => setHotelDate(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    />
                  </label>
                  <label className="md:col-span-3 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Catégorie souhaitée
                    </span>
                    <select
                      value={hotelCategory}
                      onChange={(e) => setHotelCategory(e.target.value)}
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
                    >
                      <option>Hôtel 4★ / 5★</option>
                      <option>Transfert aéroport — hôtel</option>
                      <option>Bus climatisé pour groupe</option>
                    </select>
                  </label>
                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change whitespace-nowrap"
                    >
                      <span>Demander</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <p className="mt-gutter-md font-body text-body-md text-light-on-surface-variant">
            Tarifs et disponibilités confirmés par nos conseillers — Règlement en agence ou via
            votre espace client après validation.
          </p>

          {feedbackMessage && (
            <div
              id="search-feedback"
              role="status"
              className="mt-gutter-md p-gutter-md rounded-md bg-light-surface-container-low border border-light-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-light-primary text-title-lg shrink-0"
                  aria-hidden="true"
                >
                  info
                </span>
                <p className="font-body text-body-md text-light-on-surface">{feedbackMessage}</p>
              </div>
              <a
                href="#devis"
                className="font-label text-label-lg text-light-secondary hover:underline shrink-0 whitespace-nowrap"
              >
                Finaliser la demande →
              </a>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
