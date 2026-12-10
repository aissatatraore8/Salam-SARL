import { useState } from 'react';
import { SalamLogo } from './SalamLogo';

interface HeaderBannerProps {
  dossierCount: number;
  onOpenClientSpace: () => void;
  onJumpToQuote: () => void;
}

const NAV_ITEMS = [
  { href: '#services', label: 'Services' },
  { href: '#pelerinages', label: 'Hadj & Oumrah' },
  { href: '#destinations', label: 'Destinations' },
  { href: '#parcours', label: 'Comment ça marche' },
  { href: '#blog', label: 'Conseils & Blog' },
];

export function HeaderBanner({
  dossierCount,
  onOpenClientSpace,
  onJumpToQuote,
}: HeaderBannerProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {bannerVisible && (
        <div
          id="top-banner"
          className="bg-light-primary-container text-light-on-primary border-b border-light-on-primary/15"
        >
          <div className="max-w-7xl mx-auto px-page-margin py-2 flex items-center justify-between gap-gutter-md">
            <p className="font-body text-body-md text-light-on-primary text-pretty">
              Inscriptions <strong className="font-bold">Hadj 2027</strong> et{' '}
              <strong className="font-bold">Oumrah Ramadan</strong> ouvertes — Agence agréée,
              places limitées.
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Fermer l'annonce"
              className="text-light-on-primary/80 hover:text-light-on-primary p-1 rounded-full shrink-0 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-sm flex items-center justify-between gap-gutter-md">
          <SalamLogo variant="header" />

          <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-gutter-lg">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-label text-label-lg text-light-on-surface hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={onOpenClientSpace}
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                person
              </span>
              <span>Mon espace</span>
              {dossierCount > 0 && (
                <span className="font-mono text-label-sm text-light-secondary tabular-nums">
                  ({dossierCount})
                </span>
              )}
            </button>

            <a
              href="#devis"
              onClick={(e) => {
                e.preventDefault();
                onJumpToQuote();
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md sm:px-gutter-lg py-2.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-lg hover:bg-light-tertiary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <span>Devis gratuit</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Ouvrir le menu de navigation"
              className="lg:hidden inline-flex items-center justify-center p-2 rounded-md border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="font-label text-label-lg text-light-on-surface hover:text-light-primary py-2 border-b border-light-outline-variant/50"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenClientSpace();
              }}
              className="sm:hidden inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-label-lg hover:bg-light-surface-container-low mt-gutter-xs"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                person
              </span>
              <span>Mon espace ({dossierCount})</span>
            </button>
          </div>
        )}
      </header>
    </>
  );
}
