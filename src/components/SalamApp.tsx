'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DestinationsProcessProof } from './DestinationsProcessProof';
import { HeaderBanner } from './HeaderBanner';
import { HeroAndQuickSearch } from './HeroAndQuickSearch';
import {
  AdvisorContactModal,
  GuideModal,
  LegalModal,
  OmraDetailModal,
} from './Modals';
import { PilgrimageRegistrationModal } from './PilgrimageRegistrationModal';
import { QuoteAndFooter } from './QuoteAndFooter';
import { ServicesAndPilgrimage } from './ServicesAndPilgrimage';
import {
  OMRA_PACKAGES,
  type DestinationCard,
  type GuideArticle,
  type OmraPackage,
  type QuoteRequestType,
  type SearchTabId,
  type Testimonial,
} from '../data/salamData';
import type { SafeClient } from '@/lib/clientAuth';
import type { FullDossierDTO } from '@/lib/pilgrimage';

interface SalamAppProps {
  initialClient: SafeClient | null;
  initialDossiers: FullDossierDTO[];
  initialPackages?: OmraPackage[];
  initialDestinations?: DestinationCard[];
  initialTestimonials?: Testimonial[];
  initialGuides?: GuideArticle[];
  siteSettings?: Record<string, string>;
}

export function SalamApp({
  initialClient,
  initialDossiers,
  initialPackages = OMRA_PACKAGES,
  initialDestinations,
  initialTestimonials,
  initialGuides,
  siteSettings = {},
}: SalamAppProps) {
  const router = useRouter();
  const [activeSearchTab, setActiveSearchTab] = useState<SearchTabId>('vols');
  const [prefillType, setPrefillType] = useState<QuoteRequestType>("Billet d'avion international");
  const [prefillDestination, setPrefillDestination] = useState('');
  const [prefillTrigger, setPrefillTrigger] = useState(0);

  const [currentClient, setCurrentClient] = useState<SafeClient | null>(initialClient);
  const [dossiers, setDossiers] = useState<FullDossierDTO[]>(initialDossiers);

  const [pilgrimageModal, setPilgrimageModal] = useState<{
    open: boolean;
    type: 'HADJ' | 'OUMRAH';
    packageId: string | null;
  }>({ open: false, type: 'OUMRAH', packageId: null });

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

  const goToClientSpace = (query = '') => {
    router.push(`/mon-espace${query}`);
  };

  const handleStartPilgrimage = (type: 'HADJ' | 'OUMRAH', packageId: string | null = null) => {
    if (!currentClient) {
      const nextParam = type === 'HADJ' ? 'hadj' : 'omra';
      const pkgParam = packageId ? `&pkg=${encodeURIComponent(packageId)}` : '';
      goToClientSpace(`?next=${nextParam}${pkgParam}`);
      return;
    }
    setPilgrimageModal({ open: true, type, packageId });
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

    const data = (await response.json()) as {
      dossier?: { reference: string };
      error?: string;
    };
    if (!response.ok || !data.dossier) {
      throw new Error(data.error || "Impossible d'enregistrer votre demande.");
    }

    const refresh = await fetch('/api/client/dossiers');
    if (refresh.ok) {
      const refreshed = (await refresh.json()) as {
        authenticated: boolean;
        client: SafeClient | null;
        dossiers: FullDossierDTO[];
      };
      if (refreshed.authenticated && refreshed.client) {
        setCurrentClient(refreshed.client);
        setDossiers(refreshed.dossiers);
      }
    }

    return data.dossier.reference;
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <HeaderBanner
        dossierCount={dossiers.length}
        onOpenClientSpace={() => goToClientSpace()}
        onJumpToQuote={scrollToQuote}
      />

      <main id="top" className="flex-1">
        <HeroAndQuickSearch
          activeTab={activeSearchTab}
          onTabChange={setActiveSearchTab}
          onPrefillQuote={handlePrefillQuote}
        />

        <ServicesAndPilgrimage
          packages={initialPackages}
          showPilgrimage={siteSettings.show_pilgrimage_section !== 'false'}
          onSelectSearchTab={setActiveSearchTab}
          onPrefillQuote={handlePrefillQuote}
          onInspectOmra={setSelectedOmra}
          onStartPilgrimageRegistration={handleStartPilgrimage}
        />

        <DestinationsProcessProof
          destinations={initialDestinations}
          testimonials={initialTestimonials}
          guides={initialGuides}
          showDestinations={siteSettings.show_destinations_section !== 'false'}
          showTestimonials={siteSettings.show_testimonials_section !== 'false'}
          showGuides={siteSettings.show_guides_section !== 'false'}
          onPrefillQuote={handlePrefillQuote}
          onOpenGuide={setSelectedGuide}
        />

        <QuoteAndFooter
          currentClient={currentClient}
          prefillType={prefillType}
          prefillDestination={prefillDestination}
          prefillTrigger={prefillTrigger}
          onSubmitQuote={handleSubmitQuote}
          onRequireAuth={(mode) =>
            goToClientSpace(`?mode=${mode}&next=devis`)
          }
          onOpenClientSpace={() => goToClientSpace()}
          onOpenLegal={setLegalKind}
          onOpenAdvisor={() => setAdvisorOpen(true)}
        />
      </main>

      {pilgrimageModal.open && currentClient && (
        <PilgrimageRegistrationModal
          currentClient={currentClient}
          packages={initialPackages}
          initialType={pilgrimageModal.type}
          initialPackageId={pilgrimageModal.packageId}
          onClose={() => {
            setPilgrimageModal({ open: false, type: 'OUMRAH', packageId: null });
          }}
          onSuccess={(newDossier) => {
            setDossiers((prev) => [newDossier, ...prev]);
          }}
        />
      )}

      {selectedOmra && (
        <OmraDetailModal
          pkg={selectedOmra}
          onClose={() => setSelectedOmra(null)}
          onReserve={() => {
            const pkgId = selectedOmra.id;
            setSelectedOmra(null);
            handleStartPilgrimage('OUMRAH', pkgId);
          }}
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
