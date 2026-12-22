'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SalamLogo } from '@/components/SalamLogo';

export function AdminLoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Identifiants invalides.');
        return;
      }

      router.push('/salam-gestion/dashboard');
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
        <div className="flex flex-col items-center text-center gap-3 mb-8">
          <SalamLogo />
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-light-surface-container-low text-light-secondary font-label text-label-sm uppercase tracking-wider mb-2">
              Espace Administration
            </span>
            <h1 className="font-headline text-headline-md text-light-primary">
              Connexion Salam Gestion
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Accédez à la gestion des dossiers, contenus, fonctionnalités et droits d’accès.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Identifiant</span>
            <input
              type="text"
              required
              autoComplete="username"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="admin"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface">Mot de passe</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 pr-12 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-primary"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </label>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-light-error-container border border-light-error text-light-on-error-container text-body-md"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
          >
            <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              login
            </span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-light-outline-variant text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-body-md text-light-primary hover:text-light-secondary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Retour au site public Salam SARL</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
