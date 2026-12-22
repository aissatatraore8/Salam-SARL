'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SalamLogo } from '@/components/SalamLogo';
import type { SafeClient } from '@/lib/clientAuth';

interface CompleteProfileFormProps {
  client: SafeClient;
}

export function CompleteProfileForm({ client }: CompleteProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(client.fullName || '');
  const [phone, setPhone] = useState(
    client.phone && client.phone !== 'À renseigner' ? client.phone : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/client/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Veuillez vérifier vos informations.');
        return;
      }
      router.push('/mon-espace');
      router.refresh();
    } catch {
      setError('Impossible de joindre le serveur.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-light-surface-container-lowest rounded-xl border border-light-outline-variant shadow-sm p-8">
        <div className="flex flex-col items-center text-center gap-3 mb-7">
          <SalamLogo />
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-light-surface-container-low text-light-secondary font-label text-label-sm uppercase tracking-wider mb-2">
              Finalisation du compte
            </span>
            <h1 className="font-headline text-headline-md text-light-primary">
              Complétez vos informations
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Compte <strong className="font-mono text-xs">{client.email}</strong> créé ! Indiquez
              votre nom et votre numéro pour que nos conseillers puissent vous contacter.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Nom complet *</span>
            <input
              required
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex. Moussa Traoré"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">
              Téléphone / WhatsApp *
            </span>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+223 76 00 00 00"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-light-error-container border border-light-error text-light-on-error-container text-sm"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-white font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
          >
            <span>{loading ? 'Enregistrement...' : 'Enregistrer et continuer'}</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-light-outline-variant text-center">
          <Link
            href="/"
            className="text-xs text-light-on-surface-variant hover:text-light-primary underline"
          >
            Compléter plus tard et accéder au site
          </Link>
        </div>
      </div>
    </div>
  );
}
