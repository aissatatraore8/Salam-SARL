interface SalamLogoProps {
  variant?: 'header' | 'footer';
}

export function SalamLogo({ variant = 'header' }: SalamLogoProps) {
  if (variant === 'footer') {
    return (
      <div className="flex items-center gap-1">
        <span className="font-display text-headline-md text-light-on-primary">salam</span>
        <span className="font-label text-label-sm text-light-secondary-container uppercase">
          SARL
        </span>
      </div>
    );
  }

  return (
    <a
      href="#top"
      className="flex items-center gap-gutter-sm group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md shrink-0"
    >
      <svg
        className="w-12 h-12 shrink-0"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="46" fill="#FFFFFF" stroke="#0A3D91" strokeWidth="3.5" />
        <path
          d="M68 7.5A46 46 0 0 1 95.5 56"
          stroke="#EE5323"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M22 52C22 36.5 34.5 24 50 24C58.5 24 66.1 27.8 71.2 33.8"
          stroke="#0A3D91"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M26 39H65" stroke="#0A3D91" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M18 52H74" stroke="#0A3D91" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M39 25.5C34.5 33 32 42 32 52"
          stroke="#0A3D91"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M51 24.5C54.5 32.5 56.5 42 56.5 52"
          stroke="#0A3D91"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path d="M35 55L66 31L62 34L60 32L69 27L64 36L62 34L35 55Z" fill="#EE5323" />
        <path d="M37 56L78 29L72 39L76 41L86 22L65 25L70 29L37 56Z" fill="#0A3D91" />
        <path d="M44 57L76 38L71 45L74 47L81 34L68 36L71 39L44 57Z" fill="#EE5323" />
      </svg>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1">
          <span className="font-display text-headline-md text-light-primary tracking-tight">
            salam
          </span>
          <span className="font-label text-label-sm text-light-secondary uppercase">SARL</span>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="w-3 h-0.5 bg-light-secondary rounded-full" aria-hidden="true" />
          <span className="font-label text-label-sm text-light-primary tracking-wider uppercase">
            Agence de Voyage
          </span>
          <span className="w-3 h-0.5 bg-light-secondary rounded-full" aria-hidden="true" />
        </div>
      </div>
    </a>
  );
}
