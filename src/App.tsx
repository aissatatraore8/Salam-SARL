import { useEffect, useState } from 'react';
import { DestinationsProcessProof } from './components/DestinationsProcessProof';
import { HeaderBanner } from './components/HeaderBanner';
import { HeroAndQuickSearch } from './components/HeroAndQuickSearch';
import {
  AdvisorContactModal,
  ClientSpaceModal,
  GuideModal,
  LegalModal,
  OmraDetailModal,
} from './components/Modals';
import { QuoteAndFooter } from './components/QuoteAndFooter';
import { ServicesAndPilgrimage } from './components/ServicesAndPilgrimage';
import {
  INITIAL_DOSSIERS,
  type ClientDossier,
  type GuideArticle,
  type OmraPackage,
  type QuoteRequestType,
  type SearchTabId,
} from './data/salamData';

const STORAGE_KEY = 'salam_sarl_dossiers_v1';

export default function App() {
  const [activeSearchTab, setActiveSearchTab] = useState<SearchTabId>('vols');
  const [prefillType, setPrefillType] = useState<QuoteRequestType>("Billet d'avion international");
  const [prefillDestination, setPrefillDestination] = useState('');
  const [prefillTrigger, setPrefillTrigger] = useState(0);

  const [dossiers, setDossiers] = useState<ClientDossier[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ClientDossier[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback to initial seeded dossier
    }
    return INITIAL_DOSSIERS;
  });

  const [clientSpaceOpen, setClientSpaceOpen] = useState(false);
  const [selectedOmra, setSelectedOmra] = useState<OmraPackage | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<GuideArticle | null>(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [legalKind, setLegalKind] = useState<'mentions' | 'apdp' | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dossiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [dossiers]);

  const handlePrefillQuote = (type: QuoteRequestType, destinationAndDates: string) => {
    setPrefillType(type);
    setPrefillDestination(destinationAndDates);
    setPrefillTrigger((prev) => prev + 1);
  };

  const scrollToQuote = () => {
    const el = document.getElementById('devis');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmitQuote = (payload: {
    fullName: string;
    email: string;
    requestType: QuoteRequestType;
    destinationAndDates: string;
  }) => {
    const nextNum = 42 + dossiers.length;
    const reference = `SAL-2026-${String(nextNum).padStart(4, '0')}`;
    const isPilgrimage =
      payload.requestType === 'Forfait Oumrah' || payload.requestType === 'Pré-inscription Hadj 2027';

    const newDossier: ClientDossier = {
      reference,
      fullName: payload.fullName,
      email: payload.email,
      requestType: payload.requestType,
      destinationAndDates: payload.destinationAndDates,
      createdAt: "Aujourd'hui",
      status: 'Dossier enregistré',
      checklist: isPilgrimage
        ? [
            { id: 'pass', label: 'Passeport valide (6 mois minimum)', completed: false },
            { id: 'vax', label: 'Carnet de vaccination (Méningite & Fièvre jaune)', completed: false },
            { id: 'photo', label: "2 photos d'identité sur fond blanc", completed: false },
          ]
        : [
            { id: 'pass', label: 'Copie du passeport en cours de validité', completed: false },
            { id: 'dates', label: 'Confirmation des dates flexibles', completed: true },
          ],
    };

    setDossiers((prev) => [newDossier, ...prev]);
    return reference;
  };

  const handleToggleChecklistItem = (reference: string, itemId: string) => {
    setDossiers((prev) =>
      prev.map((dossier) => {
        if (dossier.reference !== reference) return dossier;
        return {
          ...dossier,
          checklist: dossier.checklist.map((item) =>
            item.id === itemId ? { ...item, completed: !item.completed } : item
          ),
        };
      })
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <HeaderBanner
        dossierCount={dossiers.length}
        onOpenClientSpace={() => setClientSpaceOpen(true)}
        onJumpToQuote={scrollToQuote}
      />

      <main id="top" className="flex-1">
        <HeroAndQuickSearch
          activeTab={activeSearchTab}
          onTabChange={setActiveSearchTab}
          onPrefillQuote={handlePrefillQuote}
        />

        <ServicesAndPilgrimage
          onSelectSearchTab={setActiveSearchTab}
          onPrefillQuote={handlePrefillQuote}
          onInspectOmra={setSelectedOmra}
        />

        <DestinationsProcessProof
          onPrefillQuote={handlePrefillQuote}
          onOpenGuide={setSelectedGuide}
        />

        <QuoteAndFooter
          prefillType={prefillType}
          prefillDestination={prefillDestination}
          prefillTrigger={prefillTrigger}
          onSubmitQuote={handleSubmitQuote}
          onOpenClientSpace={() => setClientSpaceOpen(true)}
          onOpenLegal={setLegalKind}
          onOpenAdvisor={() => setAdvisorOpen(true)}
        />
      </main>

      {clientSpaceOpen && (
        <ClientSpaceModal
          dossiers={dossiers}
          onToggleChecklistItem={handleToggleChecklistItem}
          onClose={() => setClientSpaceOpen(false)}
          onCreateNewRequest={scrollToQuote}
        />
      )}

      {selectedOmra && (
        <OmraDetailModal
          pkg={selectedOmra}
          onClose={() => setSelectedOmra(null)}
          onReserve={handlePrefillQuote}
        />
      )}

      {selectedGuide && (
        <GuideModal
          guide={selectedGuide}
          onClose={() => setSelectedGuide(null)}
          onAskTeam={scrollToQuote}
        />
      )}

      {advisorOpen && (
        <AdvisorContactModal
          onClose={() => setAdvisorOpen(false)}
          onPrefillFromTopic={handlePrefillQuote}
        />
      )}

      {legalKind && <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />}
    </div>
  );
}
