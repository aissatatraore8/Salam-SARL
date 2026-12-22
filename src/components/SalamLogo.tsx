interface SalamLogoProps {
  variant?: 'header' | 'footer';
  imgClassName?: string;
}

export function SalamLogo({ variant = 'header', imgClassName }: SalamLogoProps) {
  if (variant === 'footer') {
    return (
      <div className="inline-flex items-center w-fit">
        <img
          src="/images/salam-logo-light.png"
          alt="Salam SARL — Agence de Voyage"
          className={`${imgClassName || 'h-12'} w-auto object-contain`}
        />
      </div>
    );
  }

  return (
    <a
      href="#top"
      className="inline-flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md shrink-0"
    >
      <img
        src="/images/salam-logo.png"
        alt="Salam SARL — Agence de Voyage"
        className="h-12 sm:h-14 w-auto object-contain transition-transform duration-state-change group-hover:scale-[1.02]"
      />
    </a>
  );
}
