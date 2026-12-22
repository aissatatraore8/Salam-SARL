'use client';

import { useState } from 'react';
import type { OmraPackage } from '@/data/salamData';
import type { SafeClient } from '@/lib/clientAuth';
import {
  PILGRIMAGE_PERIODS,
  formatFcfa,
  getTodayIsoDate,
  isPassportExpired,
  parsePriceFcfa,
  type FullDossierDTO,
} from '@/lib/pilgrimage';

interface PilgrimDraft {
  id?: number;
  firstName: string;
  lastName: string;
  relationship: string;
  isResponsible: boolean;
  gender: 'M' | 'F';
  birthDate: string;
  nationality: string;
  passportNumber: string;
  passportExpiry: string;
  phone: string;
  roomPreference: string;
  files: Record<string, File | null>;
  existingDocs?: Record<string, string>;
}

interface PilgrimageRegistrationModalProps {
  currentClient: SafeClient;
  packages: OmraPackage[];
  initialType?: 'HADJ' | 'OUMRAH';
  initialPackageId?: string | null;
  initialDraft?: FullDossierDTO | null;
  closeOnDraftSave?: boolean;
  onClose: () => void;
  onSuccess: (dossier: FullDossierDTO) => void;
}

const UPLOAD_SLOTS = [
  { key: 'PASSPORT', title: 'Passeport', hint: 'PDF, JPG · 8 Mo', icon: 'badge' },
  { key: 'PHOTO', title: "Photo d'identité", hint: 'JPG, PNG · 8 Mo', icon: 'photo_camera' },
  { key: 'VACCINATION', title: 'Vaccin / Autre', hint: 'PDF, JPG · 8 Mo', icon: 'description' },
] as const;

function createEmptyPilgrim(isResponsible = false): PilgrimDraft {
  return {
    firstName: '',
    lastName: '',
    relationship: isResponsible ? 'Responsable' : 'Participant',
    isResponsible,
    gender: 'M',
    birthDate: '',
    nationality: 'Malienne',
    passportNumber: '',
    passportExpiry: '',
    phone: '',
    roomPreference: 'Quadruple',
    files: {},
  };
}

export function PilgrimageRegistrationModal({
  currentClient,
  packages,
  initialType = 'HADJ',
  initialPackageId = null,
  initialDraft = null,
  closeOnDraftSave = false,
  onClose,
  onSuccess,
}: PilgrimageRegistrationModalProps) {
  const effectiveType: 'HADJ' | 'OUMRAH' =
    initialDraft?.pilgrimageType === 'HADJ'
      ? 'HADJ'
      : initialDraft?.pilgrimageType === 'OUMRAH'
        ? 'OUMRAH'
        : initialType;
  const isHadj = effectiveType === 'HADJ';
  const todayIso = getTodayIsoDate();
  const nameParts = (currentClient.fullName || '').trim().split(/\s+/);
  const defaultPhone =
    currentClient.phone && currentClient.phone !== 'À renseigner' ? currentClient.phone : '';

  const initialMode: 'INDIVIDUELLE' | 'FAMILIALE' =
    initialDraft?.registrationMode === 'FAMILIALE' || (initialDraft?.pilgrims.length ?? 0) > 1
      ? 'FAMILIALE'
      : 'INDIVIDUELLE';

  const currentYear = new Date().getFullYear();
  const parsedDraftFamilyName = (() => {
    if (initialDraft?.periodLabel) {
      if (initialDraft.periodLabel.includes(' · ')) {
        return initialDraft.periodLabel.split(' · ').slice(1).join(' · ').trim();
      }
      const match = initialDraft.periodLabel.match(/^Hadj\s+\d{4}\s+(.+)$/i);
      if (match?.[1]) return match[1].trim();
    }
    return nameParts.length > 1 ? `Famille ${nameParts.slice(1).join(' ')}` : '';
  })();

  const [draftDossierId, setDraftDossierId] = useState<number | null>(initialDraft?.id ?? null);
  const [stage, setStage] = useState<'mode' | 'family_setup' | 'pilgrim_dossier' | 'review'>(
    initialDraft ? (initialMode === 'FAMILIALE' ? 'pilgrim_dossier' : 'pilgrim_dossier') : 'mode'
  );
  const [registrationMode, setRegistrationMode] = useState<'INDIVIDUELLE' | 'FAMILIALE'>(
    initialMode
  );
  const [familyName, setFamilyName] = useState(parsedDraftFamilyName);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    initialDraft?.packageId || (isHadj ? '' : initialPackageId || packages[0]?.id || '')
  );
  const [periodLabel] = useState<string>(
    isHadj
      ? `Hadj ${currentYear}`
      : initialDraft?.periodLabel
        ? initialDraft.periodLabel.split(' · ')[0].trim()
        : PILGRIMAGE_PERIODS[effectiveType][0]
  );

  const [responsible, setResponsible] = useState({
    fullName: initialDraft?.fullName || currentClient.fullName || '',
    email: initialDraft?.email || currentClient.email,
    phone: initialDraft?.phone || defaultPhone,
  });

  const [pilgrims, setPilgrims] = useState<PilgrimDraft[]>(() => {
    if (initialDraft && initialDraft.pilgrims.length > 0) {
      return initialDraft.pilgrims.map((p) => {
        const existingDocs: Record<string, string> = {};
        for (const d of p.documents) {
          existingDocs[d.docType] = d.fileName;
        }
        return {
          id: p.id,
          firstName: p.firstName,
          lastName: p.lastName,
          relationship: p.relationship,
          isResponsible: p.isResponsible,
          gender: p.gender === 'F' ? 'F' : 'M',
          birthDate: p.birthDate,
          nationality: p.nationality || 'Malienne',
          passportNumber: p.passportNumber || '',
          passportExpiry: p.passportExpiry || '',
          phone: p.phone || '',
          roomPreference: p.roomPreference || 'Quadruple',
          files: {},
          existingDocs,
        };
      });
    }
    return [
      {
        ...createEmptyPilgrim(true),
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        phone: defaultPhone,
      },
    ];
  });

  const [editingPilgrimIdx, setEditingPilgrimIdx] = useState<number | null>(
    initialDraft && initialMode === 'INDIVIDUELLE' ? 0 : null
  );
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [savedDraftDossier, setSavedDraftDossier] = useState<FullDossierDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedDossier, setSubmittedDossier] = useState<FullDossierDTO | null>(null);

  const selectedPkg = packages.find((p) => p.id === selectedPackageId) ?? null;
  const unitPrice = selectedPkg
    ? parsePriceFcfa(selectedPkg.priceLabel)
    : isHadj
      ? 3600000
      : 1250000;
  const estimatedTotal = unitPrice * pilgrims.length;

  const totalSteps = registrationMode === 'FAMILIALE' ? 4 : 3;
  const currentStepNumber =
    stage === 'mode'
      ? 1
      : stage === 'family_setup'
        ? 2
        : stage === 'pilgrim_dossier'
          ? registrationMode === 'FAMILIALE'
            ? 3
            : 2
          : totalSteps;

  const selectModeCard = (mode: 'INDIVIDUELLE' | 'FAMILIALE') => {
    setError(null);
    setRegistrationMode(mode);
  };

  const proceedFromMode = () => {
    setError(null);

    if (registrationMode === 'INDIVIDUELLE') {
      setPilgrims((prev) => [{ ...(prev[0] || createEmptyPilgrim(true)), isResponsible: true }]);
      setEditingPilgrimIdx(0);
      setStage('pilgrim_dossier');
    } else {
      setPilgrims((prev) =>
        prev.length >= 2 ? prev : [prev[0] || createEmptyPilgrim(true), createEmptyPilgrim(false)]
      );
      setEditingPilgrimIdx(null);
      setStage('family_setup');
    }
  };

  const updatePilgrim = (index: number, patch: Partial<PilgrimDraft>) => {
    setPilgrims((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const updatePilgrimFile = (index: number, docKey: string, file: File | null) => {
    setPilgrims((prev) =>
      prev.map((p, i) =>
        i === index ? { ...p, files: { ...p.files, [docKey]: file } } : p
      )
    );
  };

  const setFamilyCount = (targetCount: number) => {
    const count = Math.max(2, Math.min(10, targetCount));
    setPilgrims((prev) => {
      if (count > prev.length) {
        return [...prev, ...Array.from({ length: count - prev.length }, () => createEmptyPilgrim(false))];
      }
      const sliced = prev.slice(0, count);
      if (!sliced.some((p) => p.isResponsible) && sliced[0]) {
        sliced[0] = { ...sliced[0], isResponsible: true, relationship: 'Responsable' };
      }
      return sliced;
    });
    if (editingPilgrimIdx !== null && editingPilgrimIdx >= count) setEditingPilgrimIdx(null);
  };

  const isPilgrimComplete = (p: PilgrimDraft): boolean => {
    if (!p.firstName.trim() || !p.lastName.trim() || !p.birthDate.trim()) return false;
    if (p.isResponsible && responsible.phone.trim().length < 6) return false;
    if (isPassportExpired(p.passportExpiry)) return false;
    return true;
  };

  const validateSinglePilgrim = (idx: number): boolean => {
    const p = pilgrims[idx];
    if (!p) return false;
    if (!p.firstName.trim() || !p.lastName.trim()) {
      setError(`Veuillez renseigner le prénom et le nom du pèlerin n°${idx + 1}.`);
      return false;
    }
    if (!p.birthDate.trim()) {
      setError(`Veuillez indiquer la date de naissance de ${p.firstName || `pèlerin n°${idx + 1}`}.`);
      return false;
    }
    if (p.isResponsible && responsible.phone.trim().length < 6) {
      setError('Veuillez renseigner le téléphone / WhatsApp du responsable.');
      return false;
    }
    if (isPassportExpired(p.passportExpiry)) {
      setError(
        `La date d'expiration du passeport de ${p.firstName} ${p.lastName} est dépassée. Veuillez renseigner un passeport valide.`
      );
      return false;
    }
    setError(null);
    return true;
  };

  const handleSaveSinglePilgrim = () => {
    if (editingPilgrimIdx === null) return;
    if (!validateSinglePilgrim(editingPilgrimIdx)) return;

    if (pilgrims.length === 1) {
      const resp = pilgrims[0];
      setResponsible((prev) => ({
        ...prev,
        fullName: `${resp.firstName.trim()} ${resp.lastName.trim()}`.trim() || prev.fullName,
      }));
      setStage('review');
      return;
    }

    setEditingPilgrimIdx(null);
  };

  const handleProceedFromListToReview = () => {
    for (let i = 0; i < pilgrims.length; i++) {
      if (!validateSinglePilgrim(i)) {
        return;
      }
    }
    const resp = pilgrims.find((p) => p.isResponsible) ?? pilgrims[0];
    if (resp) {
      setResponsible((prev) => ({
        ...prev,
        fullName: `${resp.firstName.trim()} ${resp.lastName.trim()}`.trim() || prev.fullName,
      }));
    }
    setStage('review');
  };

  const handleBackFromDossier = () => {
    setError(null);
    if (pilgrims.length > 1 && editingPilgrimIdx !== null) {
      setEditingPilgrimIdx(null);
    } else {
      setStage(registrationMode === 'FAMILIALE' ? 'family_setup' : 'mode');
    }
  };

  const buildRegistrationFormData = (isDraft: boolean) => {
    const formData = new FormData();
    const effectivePeriod =
      registrationMode === 'FAMILIALE' && familyName.trim()
        ? `${periodLabel} ${familyName.trim()}`
        : periodLabel;

    const respPilgrim = pilgrims.find((p) => p.isResponsible) ?? pilgrims[0];
    const computedRespName =
      respPilgrim && (respPilgrim.firstName.trim() || respPilgrim.lastName.trim())
        ? `${respPilgrim.firstName.trim()} ${respPilgrim.lastName.trim()}`.trim()
        : responsible.fullName;

    formData.append(
      'payload',
      JSON.stringify({
        isDraft,
        draftDossierId,
        pilgrimageType: effectiveType,
        registrationMode,
        packageId: selectedPackageId || null,
        periodLabel: effectivePeriod,
        responsible: {
          ...responsible,
          fullName: computedRespName,
        },
        pilgrims: pilgrims.map(({ files: _files, existingDocs: _docs, ...rest }) => rest),
      })
    );

    pilgrims.forEach((pilgrim, idx) => {
      for (const slot of UPLOAD_SLOTS) {
        const f = pilgrim.files[slot.key];
        if (f) {
          formData.append(`doc_${idx}_${slot.key}`, f);
        }
      }
    });

    return formData;
  };

  const handleSaveDraft = async () => {
    setError(null);
    setSavingDraft(true);

    try {
      const formData = buildRegistrationFormData(true);
      const [response] = await Promise.all([
        fetch('/api/pilgrimage/register', {
          method: 'POST',
          body: formData,
        }),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);

      const data = (await response.json()) as { dossier?: FullDossierDTO; error?: string };
      if (!response.ok || !data.dossier) {
        throw new Error(data.error || "Impossible d'enregistrer le brouillon.");
      }

      setDraftDossierId(data.dossier.id);
      onSuccess(data.dossier);
      if (closeOnDraftSave) {
        onClose();
        return;
      }
      setSavedDraftDossier(data.dossier);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement du brouillon.");
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmit = async () => {
    if (!acceptedTerms) {
      setError("Veuillez confirmer l'exactitude des informations et accepter les conditions.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const formData = buildRegistrationFormData(false);
      const response = await fetch('/api/pilgrimage/register', {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json()) as { dossier?: FullDossierDTO; error?: string };
      if (!response.ok || !data.dossier) {
        throw new Error(data.error || "Impossible d'enregistrer votre demande.");
      }

      setSubmittedDossier(data.dossier);
      onSuccess(data.dossier);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erreur lors de la soumission de la demande.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const activePilgrim =
    editingPilgrimIdx !== null ? (pilgrims[editingPilgrimIdx] ?? null) : null;
  const completedCount = pilgrims.filter(isPilgrimComplete).length;
  const canContinueFamily =
    familyName.trim().length > 0 &&
    pilgrims.length >= 2 &&
    pilgrims.every((p) => p.firstName.trim().length > 0 && p.lastName.trim().length > 0) &&
    pilgrims.some((p) => p.isResponsible);
  const canContinueList = pilgrims.length > 0 && completedCount === pilgrims.length;
  const canValidateActivePilgrim = Boolean(activePilgrim && isPilgrimComplete(activePilgrim));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Inscription ${isHadj ? 'Hadj' : 'Oumrah'}`}
      onClick={onClose}
    >
      <div
        className={`w-full ${
          stage === 'mode' || savingDraft || savedDraftDossier ? 'max-w-xl' : 'max-w-3xl'
        } max-h-[90vh] overflow-y-auto rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant shadow-2xl transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ==================== DRAFT SAVING LOADER ==================== */}
        {savingDraft ? (
          <div className="p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full border-4 border-light-primary/20 border-t-light-primary animate-spin" />
            <div className="space-y-1">
              <h3 className="font-headline text-xl sm:text-2xl font-bold text-light-primary">
                Enregistrement en brouillon...
              </h3>
              <p className="text-sm text-light-on-surface-variant">
                Veuillez patienter un instant pendant la sauvegarde de votre dossier.
              </p>
            </div>
          </div>
        ) : savedDraftDossier ? (
          /* ==================== DRAFT SAVED CONFIRMATION SCREEN ==================== */
          <div className="p-8 sm:p-10 text-center space-y-5">
            <div className="mx-auto w-16 h-16 rounded-full bg-light-primary text-white flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-[34px]">bookmark_added</span>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary">
                Brouillon enregistré !
              </h3>
              <p className="text-sm text-light-on-surface-variant">
                Votre dossier est sauvegardé{' '}
                <strong className="text-amber-800">en cours de remplissage</strong> sous la
                référence :
              </p>
            </div>

            <div className="inline-block px-6 py-2 rounded-full bg-light-secondary/15 text-light-secondary font-mono text-base font-bold tracking-wider border border-light-secondary/30">
              {savedDraftDossier.reference}
            </div>

            <p className="text-xs sm:text-sm text-light-on-surface-variant max-w-md mx-auto leading-relaxed">
              Vous pouvez retrouver ce brouillon à tout moment dans{' '}
              <strong className="text-light-primary">Mon espace → Mes brouillons</strong> pour
              compléter les informations restantes et finaliser votre inscription.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full border border-light-outline-variant text-light-primary font-label text-sm hover:bg-light-surface-container-low transition-colors"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  window.location.href = '/mon-espace';
                }}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">home</span>
                <span>Aller dans Mon espace</span>
              </button>
            </div>
          </div>
        ) : submittedDossier ? (
          <div className="p-8 sm:p-10 text-center space-y-5">
            <div className="mx-auto w-16 h-16 rounded-full bg-light-primary text-white flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-[36px]">check</span>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary">
                Votre inscription a été envoyée !
              </h3>
              <p className="text-sm text-light-on-surface-variant">
                Votre demande a bien été enregistrée sous la référence :
              </p>
            </div>

            <div className="inline-block px-6 py-2 rounded-full bg-light-secondary text-white font-mono text-lg font-bold tracking-wider">
              {submittedDossier.reference}
            </div>

            <p className="text-xs sm:text-sm text-light-on-surface-variant max-w-md mx-auto">
              <strong>{submittedDossier.pilgrims.length} dossier(s) individuel(s)</strong> créé(s).
              Vous recevrez une notification dès que notre équipe aura vérifié vos pièces.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  window.location.href = '/mon-espace';
                }}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">home</span>
                <span>Retour à mon espace</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Shared Crisp Top Bar on EVERY step */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  if (stage === 'mode') onClose();
                  else if (stage === 'family_setup') setStage('mode');
                  else if (stage === 'pilgrim_dossier') handleBackFromDossier();
                  else setStage('pilgrim_dossier');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-primary text-white font-label text-xs hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
                <span>Retour</span>
              </button>

              <span className="px-4 py-1.5 rounded-full bg-light-secondary text-white font-label text-xs">
                Étape {currentStepNumber} sur {totalSteps}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-light-error-container border border-light-error text-light-on-error-container text-xs sm:text-sm"
              >
                {error}
              </div>
            )}

            {/* ==================== STEP 1: MODE SELECTION ==================== */}
            {stage === 'mode' && (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[34px] text-light-primary leading-none mt-0.5">
                    group_add
                  </span>
                  <div>
                    <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary leading-tight">
                      Choisir votre inscription
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-0.5">
                      Sélectionnez le type d&apos;inscription que vous souhaitez effectuer.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Card 1: Individuelle */}
                  <button
                    type="button"
                    onClick={() => selectModeCard('INDIVIDUELLE')}
                    className={`relative group p-4 rounded-xl border-2 bg-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 text-center flex flex-col items-center gap-2.5 ${
                      registrationMode === 'INDIVIDUELLE'
                        ? 'border-light-primary ring-2 ring-light-primary/20 shadow-sm'
                        : 'border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {registrationMode === 'INDIVIDUELLE' && (
                      <span className="absolute top-2.5 right-2.5 material-symbols-outlined text-light-primary text-[20px]">
                        check_circle
                      </span>
                    )}
                    <div
                      className={`w-12 h-12 rounded-xl transition-colors flex items-center justify-center ${
                        registrationMode === 'INDIVIDUELLE'
                          ? 'bg-light-primary text-white'
                          : 'bg-light-primary/10 text-light-primary group-hover:bg-light-primary group-hover:text-white'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[26px]">person</span>
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="font-title text-title-md text-light-primary">
                        Inscription individuelle
                      </h4>
                      <p className="text-xs text-light-on-surface-variant leading-snug">
                        Pour 1 seul pèlerin. Accédez directement à vos informations et documents.
                      </p>
                    </div>
                    <span className="mt-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-light-surface-container-low text-light-primary font-mono text-xs font-semibold">
                      {formatFcfa(unitPrice)}
                    </span>
                  </button>

                  {/* Card 2: En famille */}
                  <button
                    type="button"
                    onClick={() => selectModeCard('FAMILIALE')}
                    className={`relative group p-4 rounded-xl border-2 bg-white hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 text-center flex flex-col items-center gap-2.5 ${
                      registrationMode === 'FAMILIALE'
                        ? 'border-light-secondary ring-2 ring-light-secondary/20 shadow-sm'
                        : 'border-light-outline-variant hover:border-light-secondary'
                    }`}
                  >
                    {registrationMode === 'FAMILIALE' && (
                      <span className="absolute top-2.5 right-2.5 material-symbols-outlined text-light-secondary text-[20px]">
                        check_circle
                      </span>
                    )}
                    <div
                      className={`w-12 h-12 rounded-xl transition-colors flex items-center justify-center ${
                        registrationMode === 'FAMILIALE'
                          ? 'bg-light-secondary text-white'
                          : 'bg-light-secondary/10 text-light-secondary group-hover:bg-light-secondary group-hover:text-white'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[26px]">diversity_3</span>
                    </div>
                    <div className="space-y-0.5">
                      <h4 className="font-title text-title-md text-light-primary">
                        Inscription en famille
                      </h4>
                      <p className="text-xs text-light-on-surface-variant leading-snug">
                        Inscrivez plusieurs proches dans une seule demande avec calcul du tarif en
                        direct.
                      </p>
                    </div>
                    <span className="mt-auto inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-light-secondary/10 text-light-secondary font-label text-xs">
                      2 pèlerins ou plus
                    </span>
                  </button>
                </div>

                <div className="flex justify-end pt-2 border-t border-light-outline-variant/60">
                  <button
                    type="button"
                    onClick={proceedFromMode}
                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container transition-colors"
                  >
                    <span>Continuer</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* ==================== STEP 2 (FAMILY ONLY): FAMILY NAME, COUNT & PARTICIPANTS ==================== */}
            {stage === 'family_setup' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[34px] text-light-secondary leading-none mt-0.5">
                    diversity_3
                  </span>
                  <div>
                    <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary leading-tight">
                      Famille &amp; Participants
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-0.5">
                      Renseignez le nom de famille, le nombre de pèlerins et choisissez le
                      responsable.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-xs text-light-on-surface">
                      Nom de famille / Groupe *
                    </span>
                    <input
                      type="text"
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      placeholder="Ex. Famille Traoré"
                      className="rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-sm focus:border-light-primary focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-col gap-1">
                    <span className="font-label text-xs text-light-on-surface">
                      Nombre de pèlerins
                    </span>
                    <div className="flex items-center justify-between rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-1">
                      <button
                        type="button"
                        onClick={() => setFamilyCount(pilgrims.length - 1)}
                        disabled={pilgrims.length <= 2}
                        className="w-8 h-8 rounded-full bg-white border border-light-outline-variant text-light-primary font-bold disabled:opacity-40 hover:border-light-primary"
                      >
                        −
                      </button>
                      <span className="font-title text-sm text-light-primary">
                        {pilgrims.length} pèlerins
                      </span>
                      <button
                        type="button"
                        onClick={() => setFamilyCount(pilgrims.length + 1)}
                        disabled={pilgrims.length >= 10}
                        className="w-8 h-8 rounded-full bg-white border border-light-outline-variant text-light-primary font-bold disabled:opacity-40 hover:border-light-primary"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-light-surface-container-low border border-light-secondary/30 px-4 py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-light-on-surface-variant">
                    Total estimatif ({pilgrims.length} × {formatFcfa(unitPrice)})
                  </span>
                  <span className="font-mono text-base font-bold text-light-secondary">
                    {formatFcfa(estimatedTotal)}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-light-on-surface-variant">
                    <span className="font-label text-light-primary">
                      Participants ({pilgrims.length})
                    </span>
                    <span>Cochez le responsable</span>
                  </div>

                  <div className="divide-y divide-light-outline-variant/60 rounded-lg border border-light-outline-variant bg-white">
                    {pilgrims.map((p, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5"
                      >
                        <input
                          placeholder={`Prénom ${idx + 1} *`}
                          value={p.firstName}
                          onChange={(e) => updatePilgrim(idx, { firstName: e.target.value })}
                          className="sm:col-span-4 rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                        />
                        <input
                          placeholder="Nom *"
                          value={p.lastName}
                          onChange={(e) => updatePilgrim(idx, { lastName: e.target.value })}
                          className="sm:col-span-5 rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                        />
                        <label className="sm:col-span-3 flex items-center justify-end gap-2 text-xs font-label cursor-pointer select-none pr-1">
                          <input
                            type="radio"
                            name="family-responsible"
                            checked={p.isResponsible}
                            onChange={() => {
                              setPilgrims((prev) =>
                                prev.map((item, i) => ({
                                  ...item,
                                  isResponsible: i === idx,
                                  relationship: i === idx ? 'Responsable' : 'Participant',
                                }))
                              );
                            }}
                            className="h-4 w-4 accent-light-secondary"
                          />
                          <span
                            className={
                              p.isResponsible
                                ? 'text-light-secondary'
                                : 'text-light-on-surface-variant'
                            }
                          >
                            Responsable
                          </span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStage('mode');
                    }}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-sm"
                  >
                    ← Précédent
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-light-primary/30 bg-light-surface-container-low text-light-primary font-label text-sm hover:bg-light-primary/10 disabled:opacity-50 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        save
                      </span>
                      <span>{savingDraft ? 'Enregistrement...' : 'Brouillon'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canContinueFamily}
                      onClick={() => {
                        if (!familyName.trim()) {
                          setError('Veuillez indiquer le nom de famille ou du groupe.');
                          return;
                        }
                        for (let i = 0; i < pilgrims.length; i++) {
                          if (!pilgrims[i].firstName.trim() || !pilgrims[i].lastName.trim()) {
                            setError(
                              `Veuillez renseigner le prénom et le nom du participant n°${i + 1}.`
                            );
                            return;
                          }
                        }
                        const resp = pilgrims.find((p) => p.isResponsible) ?? pilgrims[0];
                        if (resp) {
                          setResponsible((prev) => ({
                            ...prev,
                            fullName: `${resp.firstName.trim()} ${resp.lastName.trim()}`,
                          }));
                        }
                        setError(null);
                        setEditingPilgrimIdx(null);
                        setStage('pilgrim_dossier');
                      }}
                      className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-slate-200 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>Continuer</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== OPTION 2: LISTE DE DOSSIERS À COMPLÉTER (OU FICHE OUVERTE) ==================== */}
            {stage === 'pilgrim_dossier' && editingPilgrimIdx === null && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[34px] text-light-secondary leading-none mt-0.5">
                    folder_shared
                  </span>
                  <div>
                    <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary leading-tight">
                      Dossiers à compléter
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-0.5">
                      Cliquez sur chaque participant pour remplir ses informations et joindre ses
                      documents ({completedCount}/{pilgrims.length} complété
                      {completedCount > 1 ? 's' : ''}).
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-light-outline-variant/60 rounded-xl border border-light-outline-variant bg-white overflow-hidden">
                  {pilgrims.map((p, idx) => {
                    const complete = isPilgrimComplete(p);
                    const expiredPassport = isPassportExpired(p.passportExpiry);
                    const docsCount =
                      Object.values(p.files).filter(Boolean).length +
                      Object.keys(p.existingDocs || {}).filter((k) => !p.files[k]).length;
                    const started =
                      !complete &&
                      Boolean(
                        p.birthDate.trim() ||
                          p.passportNumber.trim() ||
                          p.passportExpiry.trim() ||
                          docsCount > 0
                      );
                    return (
                      <div
                        key={idx}
                        className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-light-surface-container-low/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              complete
                                ? 'bg-emerald-100 text-emerald-700'
                                : started
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-light-surface-container text-light-primary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {complete ? 'check' : started ? 'pending' : 'person'}
                            </span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-title text-sm text-light-primary">
                                {p.firstName || p.lastName
                                  ? `${p.firstName} ${p.lastName}`.trim()
                                  : `Pèlerin ${idx + 1}`}
                              </span>
                              {p.isResponsible && (
                                <span className="px-2 py-0.5 rounded-full bg-light-secondary/15 text-light-secondary font-label text-[10px]">
                                  Responsable
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-light-on-surface-variant mt-0.5">
                              <span
                                className={
                                  expiredPassport
                                    ? 'text-light-error font-label'
                                    : complete
                                      ? 'text-emerald-700 font-label'
                                      : started
                                        ? 'text-amber-700 font-label'
                                        : 'text-light-secondary font-label'
                                }
                              >
                                {expiredPassport
                                  ? 'Passeport expiré'
                                  : complete
                                    ? 'Complet ✓'
                                    : started
                                      ? 'En cours'
                                      : 'À compléter'}
                              </span>
                              <span>·</span>
                              <span>{docsCount} document(s)</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setEditingPilgrimIdx(idx);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-label border transition-all duration-150 ${
                            complete
                              ? 'border-light-outline-variant bg-white text-light-primary hover:border-light-primary hover:bg-light-surface-container-low'
                              : 'border-light-secondary/25 bg-light-secondary/10 text-light-secondary hover:bg-light-secondary hover:text-white hover:border-light-secondary'
                          }`}
                        >
                          <span>{complete ? 'Modifier' : started ? 'Continuer' : 'Remplir'}</span>
                          <span
                            className="material-symbols-outlined leading-none"
                            style={{ fontSize: '15px' }}
                          >
                            {complete ? 'edit' : 'chevron_right'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStage('family_setup');
                    }}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-sm"
                  >
                    ← Précédent
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-light-primary/30 bg-light-surface-container-low text-light-primary font-label text-sm hover:bg-light-primary/10 disabled:opacity-50 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        save
                      </span>
                      <span>{savingDraft ? 'Enregistrement...' : 'Brouillon'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canContinueList}
                      onClick={handleProceedFromListToReview}
                      className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-slate-200 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>Continuer</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {stage === 'pilgrim_dossier' && editingPilgrimIdx !== null && activePilgrim && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[34px] text-light-secondary leading-none mt-0.5">
                    person_edit
                  </span>
                  <div>
                    <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary leading-tight">
                      {pilgrims.length > 1
                        ? `Dossier de ${activePilgrim.firstName} ${activePilgrim.lastName}`
                        : 'Vos informations & documents'}
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-0.5">
                      Renseignez les informations personnelles et joignez les pièces justificatives.
                    </p>
                  </div>
                </div>

                {/* Part A: Personal Information */}
                <div className="rounded-lg border border-light-outline-variant bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-xs uppercase text-light-primary">
                      1. Informations personnelles
                    </span>
                    {!isHadj && (
                      <select
                        value={selectedPackageId}
                        onChange={(e) => setSelectedPackageId(e.target.value)}
                        className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-xs"
                      >
                        {packages.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.title} ({pkg.priceLabel})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {pilgrims.length === 1 && (
                      <>
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] font-label text-light-on-surface-variant">
                            Prénom *
                          </span>
                          <input
                            required
                            placeholder="Prénom"
                            value={activePilgrim.firstName}
                            onChange={(e) =>
                              updatePilgrim(editingPilgrimIdx, { firstName: e.target.value })
                            }
                            className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="text-[11px] font-label text-light-on-surface-variant">
                            Nom *
                          </span>
                          <input
                            required
                            placeholder="Nom"
                            value={activePilgrim.lastName}
                            onChange={(e) =>
                              updatePilgrim(editingPilgrimIdx, { lastName: e.target.value })
                            }
                            className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                          />
                        </label>
                      </>
                    )}

                    {activePilgrim.isResponsible && (
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-label text-light-on-surface-variant">
                          Téléphone / WhatsApp *
                        </span>
                        <input
                          required
                          placeholder="+223 76 00 00 00"
                          value={responsible.phone}
                          onChange={(e) =>
                            setResponsible({ ...responsible, phone: e.target.value })
                          }
                          className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                        />
                      </label>
                    )}

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-label text-light-on-surface-variant">
                        Sexe
                      </span>
                      <select
                        value={activePilgrim.gender}
                        onChange={(e) =>
                          updatePilgrim(editingPilgrimIdx, {
                            gender: e.target.value as 'M' | 'F',
                          })
                        }
                        className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                      >
                        <option value="M">Homme</option>
                        <option value="F">Femme</option>
                      </select>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-label text-light-on-surface-variant">
                        Date de naissance *
                      </span>
                      <input
                        required
                        type="date"
                        value={activePilgrim.birthDate}
                        onChange={(e) =>
                          updatePilgrim(editingPilgrimIdx, { birthDate: e.target.value })
                        }
                        className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-label text-light-on-surface-variant">
                        N° Passeport (optionnel)
                      </span>
                      <input
                        placeholder="Ex. ML123456"
                        value={activePilgrim.passportNumber}
                        onChange={(e) =>
                          updatePilgrim(editingPilgrimIdx, { passportNumber: e.target.value })
                        }
                        className="rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-3 py-1.5 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-label text-light-on-surface-variant">
                        Expiration passeport
                      </span>
                      <input
                        type="date"
                        min={todayIso}
                        value={activePilgrim.passportExpiry}
                        onChange={(e) => {
                          setError(null);
                          updatePilgrim(editingPilgrimIdx, { passportExpiry: e.target.value });
                        }}
                        className={`rounded-md border px-3 py-1.5 text-sm focus:bg-white focus:outline-none ${
                          isPassportExpired(activePilgrim.passportExpiry)
                            ? 'border-light-error bg-light-error-container/30 text-light-error focus:border-light-error'
                            : 'border-light-outline-variant bg-light-surface-container-low/60 focus:border-light-primary'
                        }`}
                      />
                      {isPassportExpired(activePilgrim.passportExpiry) && (
                        <span className="text-[11px] font-label text-light-error">
                          Passeport expiré : date dépassée.
                        </span>
                      )}
                    </label>
                  </div>
                </div>

                {/* Part B: 3 Compact Side-by-Side Document Cards */}
                <div className="rounded-lg border border-light-outline-variant bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-xs uppercase text-light-primary">
                      2. Documents justificatifs
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      Optionnel maintenant · complétable dans Mon espace
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {UPLOAD_SLOTS.map((slot) => {
                      const file = activePilgrim.files[slot.key];
                      const existingName = activePilgrim.existingDocs?.[slot.key];
                      const hasDoc = Boolean(file || existingName);
                      return (
                        <label
                          key={slot.key}
                          className={`p-3 rounded-lg border text-center flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                            hasDoc
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : 'border-light-outline-variant bg-light-surface-container-low/40 hover:border-light-secondary'
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[24px] ${
                              hasDoc ? 'text-emerald-700' : 'text-light-secondary'
                            }`}
                          >
                            {hasDoc ? 'check_circle' : slot.icon}
                          </span>
                          <span className="font-label text-xs text-light-primary">
                            {slot.title}
                          </span>
                          <span className="px-3 py-1 rounded-full border border-light-outline-variant bg-white text-[11px] font-label text-light-primary">
                            {hasDoc ? 'Remplacer' : 'Choisir un fichier'}
                          </span>
                          <span className="text-[10px] text-light-on-surface-variant truncate max-w-full">
                            {file ? file.name : existingName || slot.hint}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) =>
                              updatePilgrimFile(
                                editingPilgrimIdx,
                                slot.key,
                                e.target.files?.[0] ?? null
                              )
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                  <button
                    type="button"
                    onClick={handleBackFromDossier}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-sm"
                  >
                    {pilgrims.length > 1 ? '← Retour à la liste' : '← Précédent'}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-light-primary/30 bg-light-surface-container-low text-light-primary font-label text-sm hover:bg-light-primary/10 disabled:opacity-50 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        save
                      </span>
                      <span>{savingDraft ? 'Enregistrement...' : 'Brouillon'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canValidateActivePilgrim}
                      onClick={handleSaveSinglePilgrim}
                      className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-slate-200 disabled:cursor-not-allowed transition-colors"
                    >
                      <span>
                        {pilgrims.length > 1 ? 'Valider cette fiche' : 'Continuer'}
                      </span>
                      <span className="material-symbols-outlined text-[18px]">
                        {pilgrims.length > 1 ? 'check' : 'arrow_forward'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== FINAL STEP: REVIEW & SUBMIT ==================== */}
            {stage === 'review' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[34px] text-light-secondary leading-none mt-0.5">
                    fact_check
                  </span>
                  <div>
                    <h3 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary leading-tight">
                      Récapitulatif de votre demande
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-0.5">
                      Vérifiez vos informations avant de soumettre votre inscription.
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-light-surface-container-low border border-light-secondary/30 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-title text-sm text-light-primary">
                      {registrationMode === 'FAMILIALE'
                        ? `${familyName || 'Inscription familiale'} (${pilgrims.length} pèlerins)`
                        : 'Inscription individuelle'}
                    </p>
                    <p className="text-xs text-light-on-surface-variant">
                      Responsable : <strong>{responsible.fullName}</strong> · {responsible.phone}
                    </p>
                  </div>
                  <span className="font-mono text-base font-bold text-light-secondary">
                    {formatFcfa(estimatedTotal)}
                  </span>
                </div>

                <div className="divide-y divide-light-outline-variant/60 rounded-lg border border-light-outline-variant bg-white">
                  {pilgrims.map((p, idx) => {
                    const filesCount = Object.values(p.files).filter(Boolean).length;
                    return (
                      <div
                        key={idx}
                        className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <strong className="text-light-primary">
                            {idx + 1}. {p.firstName} {p.lastName}
                          </strong>{' '}
                          {p.isResponsible && (
                            <span className="ml-1 px-2 py-0.5 rounded-full bg-light-secondary/15 text-light-secondary font-label text-[10px]">
                              Responsable
                            </span>
                          )}
                          <span className="block sm:inline sm:ml-2 text-light-on-surface-variant">
                            Né(e) le {p.birthDate}
                          </span>
                        </div>
                        <span className="font-mono text-light-primary">
                          {filesCount} pièce(s)
                        </span>
                      </div>
                    );
                  })}
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-light-surface-container-low border border-light-outline-variant text-xs text-light-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-light-secondary"
                  />
                  <span>
                    J&apos;accepte les conditions d&apos;inscription de Salam SARL et je confirme
                    l&apos;exactitude des informations et documents fournis.
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                  <button
                    type="button"
                    onClick={() => setStage('pilgrim_dossier')}
                    className="px-5 py-2.5 rounded-full border border-light-outline-variant font-label text-sm"
                  >
                    ← Précédent
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-light-primary/30 bg-light-surface-container-low text-light-primary font-label text-sm hover:bg-light-primary/10 disabled:opacity-50 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        save
                      </span>
                      <span>{savingDraft ? 'Enregistrement...' : 'Brouillon'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !acceptedTerms}
                      onClick={handleSubmit}
                      className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-light-secondary text-white font-label text-sm hover:bg-light-tertiary disabled:bg-slate-200 disabled:text-slate-400 disabled:hover:bg-slate-200 disabled:cursor-not-allowed transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">send</span>
                      <span>{submitting ? 'Envoi en cours...' : 'Soumettre mon inscription'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
