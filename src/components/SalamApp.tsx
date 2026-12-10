'use client';

import { useState } from 'react';
import { DestinationsProcessProof } from './DestinationsProcessProof';
import { HeaderBanner } from './HeaderBanner';
import { HeroAndQuickSearch } from './HeroAndQuickSearch';
import {
  AdvisorContactModal,
  ClientSpaceModal,
  GuideModal,
  LegalModal,
  OmraDetailModal,
} from './Modals';
import { QuoteAndFooter } from './QuoteAndFooter';
import { ServicesAndPilgrimage } from './ServicesAndPilgrimage';
import {
  type ClientDossier,
  type GuideArticle,
  type OmraPackage,
  type QuoteRequestType,
  type SearchTabId,
} from '../data/salamData';

interface SalamAppProps {
  initialDossiers: ClientDossier[];
}

export function SalamApp({ initialDossiers }: SalamAppProps) {
  const [activeSearchTab, setActiveSearchTab] = useState<SearchTabId>('vols');
  const [prefillType, setPrefillType] = useState<QuoteRequestType>("Billet d'avion international");
  const [prefillDestination, setPrefillDestination] = useState('');
  const [prefillTrigger, setPrefillTrigger] = useState(0);

  const [dossiers, setDossiers] = useState<ClientDossier[]>(initialDossiers);

  const [clientSpaceOpen, setClientSpaceOpen] = useState(false);
  const [selectedOmra, setSelectedOmra] = useState<OmraPackage | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<GuideArticle | null>(null);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [legalKind, setLegalKind] = useState<'mentions' | 'apdp' | null>(null);

  const handlePrefillQuote = (type: QuoteRequestType, destinationAndDates: string) => {
    setPrefillType(type);
    setPrefillDestination(destinationAndDates);
    setPrefillTrigger((prev) => prev + 1);
  };

  const scrollToQuote = () => {
    const el = document.getElementById('devis');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmitQuote = async (payload: {
    fullName: string;
    email: string;
    requestType: QuoteRequestType;
    destinationAndDates: string;
  }): Promise<string> => {
    const response = await fetch('/api/dossiers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { dossier?: ClientDossier; error?: string };
    if (!response.ok || !data.dossier) {
      throw new Error(data.error || "Impossible d'enregistrer votre demande.");
    }

    setDossiers((prev) => [data.dossier!, ...prev]);
    return data.dossier.reference;
  };

  const handleToggleChecklistItem = async (reference: string, itemId: string) => {
    // Optimistic UI update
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

    try {
      const response = await fetch(
        `/api/dossiers/${encodeURIComponent(reference)}/checklist/${encodeURIComponent(itemId)}`,
        { method: 'PATCH' }
      );
      if (response.ok) {
        const data = (await response.json()) as { dossier?: ClientDossier };
        if (data.dossier) {
          setDossiers((prev) =>
            prev.map((d) => (d.reference === reference ? data.dossier! : d))
          );
        }
      }
    } catch (error) {
      console.error('Failed to sync checklist item with MySQL:', error);
    }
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
