'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SalamLogo } from '@/components/SalamLogo';
import { ResilientImage } from '@/components/ResilientImage';
import { PilgrimageRegistrationModal } from '@/components/PilgrimageRegistrationModal';
import type { OmraPackage } from '@/data/salamData';
import type { SafeClient } from '@/lib/clientAuth';

export interface HadjPageSettings {
  season: string;
  destination: string;
  period: string;
  duration: string;
  departure: string;
  price: string;
  deposit: string;
  paymentDeadline: string;
  agencyPhone: string;
}

interface HadjLandingPageProps {
  currentClient: SafeClient | null;
  packages: OmraPackage[];
  settings: HadjPageSettings;
}

const INCLUDED_CARDS = [
  {
    title: "Billet d'avion",
    subtitle: 'Transport aérien aller-retour',
    description:
      'Vols internationaux réguliers au départ de Bamako vers Djeddah ou Médine avec franchise bagages 2 × 23 kg et assistance embarquement.',
    image: '/images/hero-flight.jpg',
    icon: 'flight_takeoff',
  },
  {
    title: 'Hébergement',
    subtitle: 'Hôtels à La Mecque & Médine',
    description:
      'Hôtels sélectionnés selon votre formule, choisis pour leur confort et leur accessibilité vers Masjid al-Haram et Al-Masjid an-Nabawi.',
    image: '/images/hadj-hotel.jpg',
    icon: 'hotel',
  },
  {
    title: 'Arafat',
    subtitle: 'Installations prévues pour les rites',
    description:
      'Campements aménagés et climatisés à Mina et Arafat, restauration organisée et logistique encadrée pendant les jours des rites.',
    image: '/images/hadj-arafat.jpg',
    icon: 'holiday_village',
  },
  {
    title: 'Accompagnement',
    subtitle: 'Encadrement & assistance continue',
    description:
      'Équipe francophone et bambara sur place, rappels spirituels, assistance médicale et accompagnement permanent jusqu’au retour à Bamako.',
    image: '/images/omra-medina.jpg',
    icon: 'diversity_3',
  },
];

const EXTRA_INCLUDED = [
  { icon: 'badge', label: 'Visa Hadj officiel & formalités Nusuk' },
  { icon: 'health_and_safety', label: 'Assurance médicale saoudienne incluse' },
  { icon: 'restaurant', label: 'Repas inclus (selon le programme officiel)' },
  { icon: 'directions_bus', label: 'Transferts & déplacements en bus climatisés' },
  { icon: 'menu_book', label: 'Accompagnement religieux & séances de préparation' },
];

const REGISTRATION_STEPS = [
  {
    num: '01',
    icon: 'group_add',
    title: 'Choisir son inscription',
    description: 'Sélectionnez une inscription individuelle ou familiale pour inscrire vos proches.',
  },
  {
    num: '02',
    icon: 'person_edit',
    title: 'Renseigner les pèlerins',
    description: 'Ajoutez les informations personnelles de chaque participant (1 dossier par pèlerin).',
  },
  {
    num: '03',
    icon: 'upload_file',
    title: 'Transmettre les documents',
    description: 'Téléchargez les pièces demandées (passeport, photo, vaccin) pour chaque personne.',
  },
  {
    num: '04',
    icon: 'fact_check',
    title: 'Soumettre le dossier',
    description: 'Vérifiez le récapitulatif, acceptez les conditions et envoyez votre demande.',
  },
  {
    num: '05',
    icon: 'notifications_active',
    title: 'Suivre son inscription',
    description: 'Recevez les retours de l’agence, suivez la validation et les paiements dans Mon espace.',
  },
];

const FAQ_ITEMS = [
  {
    q: "Qui peut s'inscrire au Hadj ?",
    a: "Tout musulman majeur remplissant les conditions sanitaires et administratives fixées par les autorités maliennes et saoudiennes (passeport biométrique valide et vaccinations obligatoires à jour). Les personnes âgées ou à mobilité réduite peuvent être accompagnées par un membre de leur famille.",
  },
  {
    q: 'Peut-on inscrire plusieurs membres de sa famille ?',
    a: "Oui. Lors de l'inscription, choisissez le mode « Inscription familiale » pour inscrire plusieurs personnes dans une seule demande (vous-même, votre épouse, vos parents, vos frères/sœurs…). Chaque pèlerin dispose ensuite de son propre dossier individuel.",
  },
  {
    q: "Peut-on commencer l'inscription à distance ?",
    a: "Oui, toute la procédure (saisie des pèlerins, envoi des documents justificatifs, suivi de validation et suivi des paiements) se fait 100 % en ligne depuis votre compte client Salam SARL, sans obligation de vous déplacer à l'agence pour démarrer.",
  },
  {
    q: 'Quels documents faut-il fournir ?',
    a: "Un passeport biométrique valide au moins 6 mois après la date prévue de retour, des photos d'identité sur fond blanc, le carnet de vaccination international (méningite ACYW135 et fièvre jaune), ainsi que la carte d'identité/NINA ou tout autre justificatif requis pour la saison.",
  },
  {
    q: 'Peut-on payer en plusieurs fois ?',
    a: "Oui. Après validation de votre dossier, vous versez un acompte puis réglez le reste par tranches échelonnées jusqu'à la date limite fixée par l'agence. Chaque règlement est enregistré et visible en temps réel dans votre espace client.",
  },
  {
    q: 'Comment savoir si mon dossier est accepté ?',
    a: "Vous recevez automatiquement une notification dans votre espace client (/mon-espace) à chaque changement de statut : Soumise, En cours de vérification, Validée, Paiement partiel, Payée, jusqu'à Confirmée.",
  },
  {
    q: 'Que faire si un document est refusé ?',
    a: "Si une pièce est floue, expirée ou incomplète, votre conseiller vous envoie une notification précisant le motif. Vous pouvez remplacer directement ce document depuis votre espace client sans recréer votre demande.",
  },
];

export function HadjLandingPage({
  currentClient,
  packages,
  settings,
}: HadjLandingPageProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleStartRegistration = () => {
    if (!currentClient) {
      router.push('/mon-espace?next=hadj');
      return;
    }
    setModalOpen(true);
  };

  const currentYear = new Date().getFullYear();
  const hadjYearLabel = `Hadj ${currentYear}`;

  const leftTravelInfo = [
    { icon: 'flight_takeoff', label: 'Départ', value: settings.departure },
    { icon: 'location_on', label: 'Destination', value: settings.destination },
    { icon: 'calendar_month', label: 'Période', value: settings.period },
    { icon: 'schedule', label: 'Durée', value: settings.duration },
  ];

  const rightTravelInfo = [
    { icon: 'hotel', label: 'Hébergement', value: 'Hôtels et Mina/Arafat' },
    { icon: 'groups', label: 'Accompagnement', value: 'Guides religieux' },
    { icon: 'verified_user', label: 'Transport', value: 'Vol aller-retour' },
  ];

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-light-surface-container-lowest/95 backdrop-blur border-b border-light-outline-variant">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-3 flex items-center justify-between gap-4">
          <Link href="/">
            <SalamLogo variant="header" />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 font-label text-sm">
            <Link href="/" className="text-light-on-surface hover:text-light-primary">
              Accueil
            </Link>
            <a href="#infos-voyage" className="text-light-on-surface hover:text-light-primary">
              Informations
            </a>
            <a href="#forfait" className="text-light-on-surface hover:text-light-primary">
              Le forfait
            </a>
            <a href="#conditions" className="text-light-on-surface hover:text-light-primary">
              Conditions
            </a>
            <a href="#tarifs" className="text-light-on-surface hover:text-light-primary">
              Tarifs
            </a>
            <a href="#faq" className="text-light-on-surface hover:text-light-primary">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/mon-espace"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant text-light-primary font-label text-xs hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[16px]">person</span>
              <span>{currentClient ? 'Mon espace' : 'Connexion'}</span>
            </Link>
            <button
              type="button"
              onClick={handleStartRegistration}
              className="px-4 sm:px-5 py-2 rounded-full bg-light-secondary text-white font-label text-xs sm:text-sm hover:bg-light-tertiary transition-colors whitespace-nowrap"
            >
              Commencer mon inscription
            </button>
          </div>
        </div>
      </header>

      {/* ==================== 1. PRÉSENTATION DU HADJ (HERO) ==================== */}
      <section className="relative min-h-[480px] lg:min-h-[540px] flex items-center overflow-hidden pb-16">
        <ResilientImage
          src="/images/hadj-makkah.jpg"
          alt="La Kaaba entourée de pèlerins pendant le Hadj à La Mecque"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#001845]/92 via-[#002868]/78 to-[#001845]/45" />

        <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="max-w-2xl space-y-5">
            <span className="inline-block px-4 py-1.5 rounded-full bg-light-secondary text-white font-label text-xs uppercase tracking-wider shadow-sm">
              {hadjYearLabel}
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] lg:leading-[62px] font-bold text-white text-balance">
              Accomplissez votre Hadj avec Salam SARL
            </h1>

            <p className="font-body text-base sm:text-lg text-white/90 leading-relaxed text-pretty max-w-xl">
              Un voyage spirituel unique vers les lieux saints de l&apos;Islam, organisé avec soin
              et accompagnement de Bamako jusqu&apos;à La Mecque et Médine.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleStartRegistration}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary shadow-lg transition-all hover:-translate-y-0.5"
              >
                <span className="material-symbols-outlined text-[20px]">edit_note</span>
                <span>Commencer mon inscription</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. INFORMATIONS SUR LE VOYAGE (CARTE CHEVAUCHANTE STYLE MAQUETTE) ==================== */}
      <section id="infos-voyage" className="relative z-20 -mt-12 pb-10 w-full px-4 sm:px-6 lg:px-10">
        <div className="bg-white rounded-2xl border border-light-outline-variant p-6 sm:p-8 shadow-md space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-light-primary text-white flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">travel_explore</span>
            </span>
            <h2 className="font-title text-title-lg text-light-primary">
              Informations sur le voyage
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2 md:divide-x md:divide-light-outline-variant/70">
            <div className="space-y-2">
              {leftTravelInfo.map((item) => (
                <div
                  key={item.label}
                  className="group flex items-center gap-3 px-2.5 py-2 -mx-2.5 rounded-xl hover:bg-light-surface-container-low hover:-translate-y-0.5 transition-all duration-200"
                >
                  <span className="material-symbols-outlined text-[22px] text-light-primary group-hover:text-light-secondary transition-colors shrink-0">
                    {item.icon}
                  </span>
                  <p className="text-sm sm:text-[15px] text-light-on-surface">
                    <strong className="font-label text-light-primary">{item.label} :</strong>{' '}
                    <span className="text-light-on-surface-variant">{item.value}</span>
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 md:pl-10">
              {rightTravelInfo.map((item) => (
                <div
                  key={item.label}
                  className="group flex items-center gap-3 px-2.5 py-2 -mx-2.5 rounded-xl hover:bg-light-surface-container-low hover:-translate-y-0.5 transition-all duration-200"
                >
                  <span className="material-symbols-outlined text-[22px] text-light-primary group-hover:text-light-secondary transition-colors shrink-0">
                    {item.icon}
                  </span>
                  <p className="text-sm sm:text-[15px] text-light-on-surface">
                    <strong className="font-label text-light-primary">{item.label} :</strong>{' '}
                    <span className="text-light-on-surface-variant">{item.value}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. CE QUE COMPREND LE FORFAIT (4 CARTES PHOTO ÉPURÉES) ==================== */}
      <section id="forfait" className="pb-14 w-full px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-light-secondary/10 text-light-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">card_giftcard</span>
          </span>
          <h2 className="font-title text-title-lg text-light-primary">
            Ce que comprend le forfait
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {INCLUDED_CARDS.map((card) => (
            <article
              key={card.title}
              className="group bg-white rounded-2xl border border-light-outline-variant overflow-hidden shadow-sm hover:-translate-y-1.5 hover:shadow-md transition-all duration-200 flex flex-col"
            >
              <div className="relative h-40 overflow-hidden">
                <ResilientImage
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-4 text-center space-y-0.5">
                <h3 className="font-title text-title-md text-light-primary">{card.title}</h3>
                <p className="font-body text-xs text-light-on-surface-variant">{card.subtitle}</p>
              </div>
            </article>
          ))}
        </div>

        {/* Extra included badges */}
        <div className="bg-white rounded-2xl border border-light-outline-variant p-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {EXTRA_INCLUDED.map((extra) => (
              <span
                key={extra.label}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-light-surface-container-low border border-light-outline-variant/70 text-xs font-label text-light-primary"
              >
                <span className="material-symbols-outlined text-light-secondary text-[16px]">
                  {extra.icon}
                </span>
                <span>{extra.label}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. CONDITIONS D'INSCRIPTION ==================== */}
      <section id="conditions" className="py-16 w-full px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="max-w-2xl space-y-2">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary">
            Préparer son dossier
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">
            Les conditions d&apos;inscription
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Voici les informations et pièces à préparer avant de lancer votre inscription en ligne.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-light-outline-variant p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-light-primary/10 text-light-primary flex items-center justify-center">
                <span className="material-symbols-outlined">person_book</span>
              </div>
              <div>
                <h3 className="font-title text-title-lg text-light-primary">
                  Informations personnelles
                </h3>
                <p className="text-xs text-light-on-surface-variant">
                  À renseigner pour chaque pèlerin inscrit
                </p>
              </div>
            </div>
            <ul className="space-y-2.5 text-body-md text-light-on-surface">
              {[
                'Nom et prénom complets (conformes au passeport)',
                'Date et lieu de naissance',
                'Sexe et nationalité',
                'Numéro de téléphone / WhatsApp joignable',
                'Adresse de résidence et contact d’urgence',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-light-primary text-[20px] shrink-0">
                    check_circle
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-light-outline-variant p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-light-secondary/10 text-light-secondary flex items-center justify-center">
                <span className="material-symbols-outlined">folder_open</span>
              </div>
              <div>
                <h3 className="font-title text-title-lg text-light-primary">
                  Documents à fournir
                </h3>
                <p className="text-xs text-light-on-surface-variant">
                  Transmissibles en photo ou PDF dans votre espace privé
                </p>
              </div>
            </div>
            <ul className="space-y-2.5 text-body-md text-light-on-surface">
              {[
                'Passeport biométrique valide (au moins 6 mois après le retour)',
                "Photo d'identité récente sur fond blanc",
                "Carte d'identité ou carte NINA (si demandée)",
                'Carnet de vaccination international (Méningite ACYW135 & Fièvre jaune)',
                "Autres documents demandés par l'agence ou les autorités compétentes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-light-secondary text-[20px] shrink-0">
                    description
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-light-on-surface-variant pt-2 border-t border-light-outline-variant/60 italic">
              La liste définitive est actualisée selon les exigences officielles de la saison{' '}
              {settings.season}.
            </p>
          </div>
        </div>
      </section>

      {/* ==================== 5. TARIFS ET MODALITÉS DE PAIEMENT ==================== */}
      <section
        id="tarifs"
        className="py-16 bg-light-surface-container-low border-y border-light-outline-variant"
      >
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="rounded-2xl overflow-hidden border border-light-outline-variant shadow-md grid grid-cols-1 lg:grid-cols-12 bg-white">
            {/* Left Price Highlight */}
            <div className="lg:col-span-5 bg-light-primary text-white p-8 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-white/15 font-label text-xs uppercase tracking-widest">
                  Forfait Hadj · {settings.season}
                </span>
                <p className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
                  {settings.price}
                </p>
                <p className="text-sm text-white/80">
                  Prix indicatif par pèlerin, confirmé par l&apos;agence selon le barème officiel de
                  la saison.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartRegistration}
                className="w-full py-3.5 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary transition-colors"
              >
                Commencer mon inscription
              </button>
            </div>

            {/* Right Payment Terms */}
            <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
              <div>
                <span className="font-label text-xs uppercase tracking-wider text-light-secondary">
                  Transparence financière
                </span>
                <h2 className="font-headline text-headline-md text-light-primary mt-1">
                  Tarifs et modalités de paiement
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/70">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Montant de l&apos;acompte
                  </span>
                  <p className="font-title text-title-md text-light-primary mt-1">
                    {settings.deposit}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/70">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Paiement échelonné
                  </span>
                  <p className="font-title text-title-md text-light-primary mt-1">
                    Oui, en plusieurs versements suivis dans Mon espace
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/70">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Dates limites de paiement
                  </span>
                  <p className="font-title text-title-md text-light-primary mt-1">
                    {settings.paymentDeadline}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-light-surface-container-low border border-light-outline-variant/70">
                  <span className="text-xs font-label uppercase text-light-on-surface-variant">
                    Moyens de paiement acceptés
                  </span>
                  <p className="font-title text-title-md text-light-primary mt-1">
                    Espèces en agence, Orange Money, Moov Money, Virement bancaire
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. LES 5 ÉTAPES DE L'INSCRIPTION ==================== */}
      <section className="py-16 w-full px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary">
            Simple, clair et à distance
          </span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">
            Les 5 étapes de votre inscription
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {REGISTRATION_STEPS.map((st) => (
            <div
              key={st.num}
              className="bg-white rounded-xl border border-light-outline-variant p-5 shadow-sm flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-light-secondary">{st.num}</span>
                <span className="material-symbols-outlined text-light-primary text-[22px]">
                  {st.icon}
                </span>
              </div>
              <h3 className="font-title text-title-md text-light-primary">{st.title}</h3>
              <p className="font-body text-sm text-light-on-surface-variant leading-relaxed">
                {st.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== 7. QUESTIONS FRÉQUENTES (FAQ) ==================== */}
      <section
        id="faq"
        className="py-16 bg-light-surface-container-low border-t border-light-outline-variant"
      >
        <div className="max-w-4xl w-full mx-auto px-page-margin space-y-8">
          <div className="text-center space-y-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary">
              Vos questions, nos réponses
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-primary">
              Questions fréquentes sur le Hadj
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white rounded-xl border border-light-outline-variant overflow-hidden shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-light-surface-container-low/40 transition-colors"
                  >
                    <span className="font-title text-title-md text-light-primary">{item.q}</span>
                    <span className="material-symbols-outlined text-light-secondary shrink-0">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-body-md text-light-on-surface-variant leading-relaxed border-t border-light-outline-variant/40">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 8. BOUTON FINAL D'INSCRIPTION ==================== */}
      <section className="py-16 w-full px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl bg-gradient-to-br from-light-primary via-light-primary to-light-primary-container text-white p-10 sm:p-14 text-center space-y-5 shadow-lg">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold">
            Prêt à accomplir votre Hadj ?
          </h2>
          <p className="font-body text-base sm:text-lg text-white/85 max-w-xl mx-auto">
            Commencez votre démarche d&apos;inscription en ligne avec Salam SARL et bénéficiez d&apos;un
            accompagnement complet de Bamako jusqu&apos;aux lieux saints.
          </p>
          <div className="pt-2 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleStartRegistration}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary shadow-lg transition-all"
            >
              <span>Commencer mon inscription</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
            <span className="text-xs font-label uppercase tracking-wider text-white/75">
              Inscription individuelle ou familiale
            </span>
          </div>
        </div>
      </section>

      {/* Real Hadj Registration Modal */}
      {modalOpen && currentClient && (
        <PilgrimageRegistrationModal
          currentClient={currentClient}
          packages={packages}
          initialType="HADJ"
          initialPackageId={null}
          onClose={() => setModalOpen(false)}
          onSuccess={() => {
            // Keep confirmation visible inside modal; user clicks "Accéder à Mon espace client"
          }}
        />
      )}
    </div>
  );
}
