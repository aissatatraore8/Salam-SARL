import {
  DESTINATION_CARDS,
  GUIDE_ARTICLES,
  PROCESS_STEPS,
  TESTIMONIALS,
  type DestinationCard,
  type GuideArticle,
  type QuoteRequestType,
  type Testimonial,
} from '../data/salamData';
import { ResilientImage } from './ResilientImage';

interface DestinationsProcessProofProps {
  destinations?: DestinationCard[];
  testimonials?: Testimonial[];
  guides?: GuideArticle[];
  showDestinations?: boolean;
  showTestimonials?: boolean;
  showGuides?: boolean;
  onPrefillQuote: (type: QuoteRequestType, destinationAndDates: string) => void;
  onOpenGuide: (guide: GuideArticle) => void;
}

export function DestinationsProcessProof({
  destinations = DESTINATION_CARDS,
  testimonials = TESTIMONIALS,
  guides = GUIDE_ARTICLES,
  showDestinations = true,
  showTestimonials = true,
  showGuides = true,
  onPrefillQuote,
  onOpenGuide,
}: DestinationsProcessProofProps) {
  return (
    <>
      {showDestinations && (
      <section
        id="destinations"
        className="bg-light-surface-container-low py-section border-y border-light-outline-variant"
      >
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-gutter-xs max-w-2xl mb-gutter-xl">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Billetterie internationale
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Vols réguliers &amp; destinations phares
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Accès direct aux meilleures compagnies aériennes (Air France, Turkish Airlines, Royal
              Air Maroc, Ethiopian, Saudia) avec modification flexible.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {destinations.map((dest) => (
              <a
                key={dest.id}
                href="#devis"
                onClick={() => onPrefillQuote("Billet d'avion international", dest.prefillDestination)}
                className="group bg-light-surface-container-lowest rounded-lg border border-light-outline-variant overflow-hidden shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col justify-between h-full"
              >
                <div>
                  <div className="h-48 overflow-hidden">
                    <ResilientImage
                      src={dest.imageUrl}
                      alt={dest.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-surface-enter"
                      fallbackIcon="public"
                      fallbackLabel={dest.city}
                    />
                  </div>
                  <div className="p-gutter-lg flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-lg text-light-primary">{dest.city}</h3>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                        {dest.routeCode}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {dest.description}
                    </p>
                  </div>
                </div>
                <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm flex items-center justify-between border-t border-light-outline-variant">
                  <span className="font-title text-title-md text-light-primary tabular-nums">
                    {dest.priceLabel}
                  </span>
                  <span className="font-label text-label-sm text-light-secondary">
                    Aller-retour →
                  </span>
                </div>
              </a>
            ))}

            <a
              href="#devis"
              onClick={() =>
                onPrefillQuote(
                  "Billet d'avion international",
                  'Tarif sur mesure (Dubaï, Casablanca, Abidjan, Dakar ou Montréal)'
                )
              }
              className="group bg-light-primary text-light-on-primary rounded-lg p-gutter-lg shadow-sm hover:bg-light-primary-container transition-colors duration-state-change flex flex-col justify-between h-full"
            >
              <div className="flex flex-col gap-gutter-md">
                <div className="w-12 h-12 rounded-full bg-light-secondary text-light-on-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    public
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-light-on-primary text-balance">
                  Toutes destinations
                </h3>
                <p className="font-body text-body-md text-light-on-primary/85 text-pretty">
                  Dubaï, Casablanca, Abidjan, Dakar ou Montréal : nos conseillers comparent les
                  itinéraires en temps réel pour vous offrir le meilleur tarif.
                </p>
              </div>
              <div className="pt-gutter-lg flex items-center justify-between border-t border-light-on-primary/20">
                <span className="font-label text-label-lg text-light-on-primary">
                  Demander un tarif sur mesure
                </span>
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
            </a>
          </div>
        </div>
      </section>
      )}

      <section id="parcours" className="py-section w-full px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Pourquoi Salam SARL
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Un accompagnement fiable de bout en bout
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Agence agréée pour le Hadj et la Oumrah, Salam SARL privilégie la transparence des
              prix, le suivi humain et le règlement sécurisé en agence.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {PROCESS_STEPS.map((step) => (
              <article
                key={step.code}
                className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
              >
                <span className="font-mono text-mono-md text-light-secondary">{step.code}</span>
                <h3 className="font-title text-title-lg text-light-primary">{step.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {showTestimonials && (
      <section className="bg-light-surface-container-low py-section border-y border-light-outline-variant">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-gutter-xs max-w-2xl mb-gutter-xl">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Retours d&apos;expérience
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              La confiance de nos voyageurs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md h-full"
              >
                <p className="font-body text-body-md text-light-on-surface text-pretty">
                  {item.quote}
                </p>
                <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div>
                    <p className="font-title text-title-md text-light-primary">{item.author}</p>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {item.context}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0">
                    {item.date}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {showGuides && (
      <section id="blog" className="py-section w-full px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-sm text-light-secondary uppercase tracking-wider">
              Guides pratiques &amp; Actualités
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary text-balance">
              Préparez votre départ sereinement
            </h2>
          </div>
          <a
            href="#devis"
            className="font-label text-label-lg text-light-primary hover:text-light-secondary transition-colors duration-state-change whitespace-nowrap"
          >
            Poser une question à l&apos;équipe →
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {guides.map((guide) => (
            <button
              key={guide.id}
              type="button"
              onClick={() => onOpenGuide(guide)}
              className="text-left bg-light-surface-container-lowest rounded-lg border border-light-outline-variant p-gutter-lg shadow-sm hover:border-light-primary transition-colors duration-state-change flex flex-col justify-between gap-gutter-md h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-secondary uppercase">
                  {guide.category}
                </span>
                <h3 className="font-title text-title-lg text-light-primary">{guide.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {guide.excerpt}
                </p>
              </div>
              <span className="font-label text-label-sm text-light-primary">
                {guide.readTime} →
              </span>
            </button>
          ))}
        </div>
      </section>
      )}
    </>
  );
}
