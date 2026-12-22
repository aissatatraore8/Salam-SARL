'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { SafeAdminUser } from '@/lib/auth';
import {
  ALL_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
  hasPermission,
  type AdminRole,
  type PermissionKey,
} from '@/lib/permissions';
import { SalamLogo } from '@/components/SalamLogo';
import { AdminDossiersManager } from '@/components/admin/AdminDossiersManager';
import type { FullDossierDTO, NotificationDTO } from '@/lib/pilgrimage';

type TabId =
  | 'overview'
  | 'dossiers'
  | 'accepted'
  | 'packages'
  | 'destinations'
  | 'testimonials'
  | 'guides'
  | 'users'
  | 'settings'
  | 'profile';

interface DossierRow {
  id: number;
  reference: string;
  fullName: string;
  email: string;
  requestType: string;
  destinationAndDates: string;
  status: string;
  createdAt: string;
}

interface PackageRow {
  id: string;
  badge: string;
  badgeVariant: string;
  title: string;
  duration: string;
  subtitle: string;
  priceLabel: string;
  imageUrl: string;
}

interface DestinationRow {
  id: string;
  city: string;
  routeCode: string;
  description: string;
  priceLabel: string;
  imageUrl: string;
}

interface TestimonialRow {
  id: string;
  quote: string;
  author: string;
  context: string;
  dateLabel: string;
}

interface GuideRow {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  readTime: string;
}

interface SettingRow {
  key: string;
  value: string;
  label: string;
  category: string;
}

interface AdminDashboardProps {
  currentUser: SafeAdminUser;
  initialDossiers: FullDossierDTO[];
  initialNotifications: NotificationDTO[];
  initialUsers: SafeAdminUser[];
  initialPackages: PackageRow[];
  initialDestinations: DestinationRow[];
  initialTestimonials: TestimonialRow[];
  initialGuides: GuideRow[];
  initialSettings: SettingRow[];
}

export function AdminDashboard({
  currentUser,
  initialDossiers,
  initialNotifications,
  initialUsers,
  initialPackages,
  initialDestinations,
  initialTestimonials,
  initialGuides,
  initialSettings,
}: AdminDashboardProps) {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<SafeAdminUser>(currentUser);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    fullName: currentUser.fullName,
    email: currentUser.email ?? '',
    currentPassword: '',
    newPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [dossiers, setDossiers] = useState<FullDossierDTO[]>(initialDossiers);
  const [notifications, setNotifications] = useState<NotificationDTO[]>(initialNotifications);
  const [users, setUsers] = useState<SafeAdminUser[]>(initialUsers);
  const [packages, setPackages] = useState<PackageRow[]>(initialPackages);
  const [destinations, setDestinations] = useState<DestinationRow[]>(initialDestinations);
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>(initialTestimonials);
  const [guides, setGuides] = useState<GuideRow[]>(initialGuides);
  const [settings, setSettings] = useState<SettingRow[]>(initialSettings);

  // New User Form
  const [newUser, setNewUser] = useState({
    login: '',
    password: '',
    fullName: '',
    email: '',
    role: 'CONSEILLER' as AdminRole,
    permissions: [...ROLE_DEFAULT_PERMISSIONS.CONSEILLER] as PermissionKey[],
  });

  // New Package Form
  const [newPkg, setNewPkg] = useState({
    badge: 'Départ 2027',
    badgeVariant: 'primary',
    title: '',
    duration: '14J / 13N',
    subtitle: '',
    priceLabel: '',
  });

  // New Destination Form
  const [newDest, setNewDest] = useState({
    city: '',
    routeCode: 'BKO → ',
    description: '',
    priceLabel: '',
  });

  // New Testimonial Form
  const [newTestimonial, setNewTestimonial] = useState({
    author: '',
    context: 'Bamako · Client Salam SARL',
    dateLabel: 'Déc 2026',
    quote: '',
  });

  // New Guide Form
  const [newGuide, setNewGuide] = useState({
    category: 'Visas',
    title: '',
    excerpt: '',
    readTime: 'Lire le guide · 4 min',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/salam-gestion');
    router.refresh();
  };

  // --- DOSSIERS ---
  const handleStatusChange = async (id: number, status: string) => {
    const res = await fetch(`/api/admin/dossiers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setDossiers((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
      notify('Statut du dossier mis à jour.');
    }
  };

  const handleDeleteDossier = async (id: number) => {
    const res = await fetch(`/api/admin/dossiers/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setDossiers((prev) => prev.filter((d) => d.id !== id));
      notify('Dossier supprimé.');
    }
  };

  // --- USERS & RBAC ---
  const handleRolePresetChange = (role: AdminRole) => {
    setNewUser((prev) => ({
      ...prev,
      role,
      permissions: [...ROLE_DEFAULT_PERMISSIONS[role]],
    }));
  };

  const toggleNewUserPerm = (perm: PermissionKey) => {
    setNewUser((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newUser),
    });
    const data = (await res.json()) as { user?: SafeAdminUser; error?: string };
    if (!res.ok || !data.user) {
      notify(data.error || 'Erreur lors de la création.');
      return;
    }
    setUsers((prev) => [...prev, data.user!]);
    setNewUser({
      login: '',
      password: '',
      fullName: '',
      email: '',
      role: 'CONSEILLER',
      permissions: [...ROLE_DEFAULT_PERMISSIONS.CONSEILLER],
    });
    notify(`Utilisateur "${data.user.login}" créé avec succès.`);
  };

  const handleToggleUserPerm = async (user: SafeAdminUser, perm: PermissionKey) => {
    const nextPerms = user.permissions.includes(perm)
      ? user.permissions.filter((p) => p !== perm)
      : [...user.permissions, perm];

    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions: nextPerms }),
    });
    const data = (await res.json()) as { user?: SafeAdminUser };
    if (res.ok && data.user) {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user! : u)));
      notify(`Droits d'accès mis à jour pour ${user.login}.`);
    }
  };

  const handleToggleUserActive = async (user: SafeAdminUser) => {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    const data = (await res.json()) as { user?: SafeAdminUser; error?: string };
    if (!res.ok || !data.user) {
      notify(data.error || 'Action refusée.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user! : u)));
    notify(`Compte ${user.login} ${data.user.isActive ? 'activé' : 'désactivé'}.`);
  };

  const handleDeleteUser = async (user: SafeAdminUser) => {
    const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      notify(data.error || 'Suppression refusée.');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    notify(`Utilisateur ${user.login} supprimé.`);
  };

  // --- PACKAGES ---
  const handleCreatePackage = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newPkg,
        features: [
          "Billet d'avion aller-retour et visa inclus",
          'Hébergement proche des lieux saints',
          'Encadrement Salam SARL permanent',
        ],
      }),
    });
    const data = (await res.json()) as { pkg?: PackageRow; error?: string };
    if (res.ok && data.pkg) {
      setPackages((prev) => [data.pkg!, ...prev]);
      setNewPkg({
        badge: 'Départ 2027',
        badgeVariant: 'primary',
        title: '',
        duration: '14J / 13N',
        subtitle: '',
        priceLabel: '',
      });
      notify('Forfait ajouté et publié sur le site.');
    }
  };

  const handleDeletePackage = async (id: string) => {
    const res = await fetch(`/api/admin/packages/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPackages((prev) => prev.filter((p) => p.id !== id));
      notify('Forfait supprimé.');
    }
  };

  // --- DESTINATIONS ---
  const handleCreateDestination = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/destinations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDest),
    });
    const data = (await res.json()) as { destination?: DestinationRow };
    if (res.ok && data.destination) {
      setDestinations((prev) => [...prev, data.destination!]);
      setNewDest({ city: '', routeCode: 'BKO → ', description: '', priceLabel: '' });
      notify('Destination ajoutée.');
    }
  };

  const handleDeleteDestination = async (id: string) => {
    const res = await fetch(`/api/admin/destinations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setDestinations((prev) => prev.filter((d) => d.id !== id));
      notify('Destination supprimée.');
    }
  };

  // --- TESTIMONIALS ---
  const handleCreateTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTestimonial),
    });
    const data = (await res.json()) as { testimonial?: TestimonialRow };
    if (res.ok && data.testimonial) {
      setTestimonials((prev) => [...prev, data.testimonial!]);
      setNewTestimonial({
        author: '',
        context: 'Bamako · Client Salam SARL',
        dateLabel: 'Déc 2026',
        quote: '',
      });
      notify('Témoignage publié.');
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    const res = await fetch(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      notify('Témoignage supprimé.');
    }
  };

  // --- GUIDES ---
  const handleCreateGuide = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/guides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newGuide),
    });
    const data = (await res.json()) as { guide?: GuideRow };
    if (res.ok && data.guide) {
      setGuides((prev) => [...prev, data.guide!]);
      setNewGuide({
        category: 'Visas',
        title: '',
        excerpt: '',
        readTime: 'Lire le guide · 4 min',
      });
      notify('Guide pratique publié.');
    }
  };

  const handleDeleteGuide = async (id: string) => {
    const res = await fetch(`/api/admin/guides/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setGuides((prev) => prev.filter((g) => g.id !== id));
      notify('Guide supprimé.');
    }
  };

  // --- PROFILE ---
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = (await res.json()) as { user?: SafeAdminUser; error?: string };
      if (!res.ok || !data.user) {
        notify(data.error || 'Impossible de mettre à jour le profil.');
        return;
      }
      setAdminUser(data.user);
      setUsers((prev) => prev.map((u) => (u.id === data.user!.id ? data.user! : u)));
      setProfileForm((prev) => ({
        ...prev,
        fullName: data.user!.fullName,
        email: data.user!.email ?? '',
        currentPassword: '',
        newPassword: '',
      }));
      notify('Profil mis à jour avec succès.');
    } finally {
      setSavingProfile(false);
    }
  };

  // --- SETTINGS ---
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settings: settings.map((s) => ({ key: s.key, value: s.value })),
      }),
    });
    if (res.ok) {
      notify('Paramètres et fonctionnalités du site enregistrés.');
    }
  };

  const allNavItems: { id: TabId; label: string; icon: string; perm?: PermissionKey }[] = [
    { id: 'overview', label: "Vue d'ensemble", icon: 'dashboard' },
    { id: 'dossiers', label: 'Dossiers & Devis', icon: 'folder_shared', perm: 'manage_dossiers' },
    { id: 'accepted', label: 'Demandes acceptées', icon: 'task_alt', perm: 'manage_dossiers' },
    { id: 'packages', label: 'Forfaits Hadj & Omra', icon: 'mosque', perm: 'manage_packages' },
    { id: 'destinations', label: 'Destinations', icon: 'flight_takeoff', perm: 'manage_destinations' },
    { id: 'testimonials', label: 'Témoignages', icon: 'reviews', perm: 'manage_testimonials' },
    { id: 'guides', label: 'Guides pratiques', icon: 'menu_book', perm: 'manage_guides' },
    { id: 'users', label: 'Utilisateurs & Droits', icon: 'admin_panel_settings', perm: 'manage_users' },
    { id: 'settings', label: 'Fonctionnalités & Site', icon: 'tune', perm: 'manage_settings' },
  ];
  const navItems = allNavItems.filter(
    (item) => !item.perm || hasPermission(currentUser, item.perm)
  );

  const userInitials = (() => {
    const parts = (adminUser.fullName || adminUser.login || 'AD')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (parts[0] || 'AD').slice(0, 2).toUpperCase();
  })();

  const unreadNotifs = notifications.filter((n) => !n.isRead);
  const unreadAlertsCount = activeTab === 'dossiers' ? 0 : unreadNotifs.length;

  const markAdminNotificationsRead = async () => {
    if (notifications.some((n) => !n.isRead)) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      try {
        await fetch('/api/admin/notifications', { method: 'POST' });
      } catch {
        // Ignore network error; UI already updated
      }
    }
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setNotifMenuOpen(false);
    setUserMenuOpen(false);
    if (tab === 'dossiers') {
      void markAdminNotificationsRead();
    }
  };

  const notifBreakdown = (() => {
    const counts = { HADJ: 0, OUMRAH: 0, FLIGHT: 0, VISA: 0 };
    for (const n of unreadNotifs) {
      const linked = n.dossierId ? dossiers.find((d) => d.id === n.dossierId) : null;
      const text = `${linked?.pilgrimageType ?? ''} ${linked?.requestType ?? ''} ${n.title} ${n.message}`;
      if (/hadj/i.test(text)) counts.HADJ++;
      else if (/oumra|omra/i.test(text)) counts.OUMRAH++;
      else if (/visa/i.test(text)) counts.VISA++;
      else counts.FLIGHT++;
    }
    return [
      { id: 'HADJ', label: 'Hadj', icon: '/images/icon-hadj.png', count: counts.HADJ },
      { id: 'OUMRAH', label: 'Oumrah', icon: '/images/icon-oumrah.png', count: counts.OUMRAH },
      { id: 'FLIGHT', label: "Billet d'avion", icon: '/images/icon-billet.png', count: counts.FLIGHT },
      { id: 'VISA', label: 'Visa', icon: '/images/icon-visa.png', count: counts.VISA },
    ].filter((item) => item.count > 0);
  })();

  return (
    <div className="min-h-screen bg-light-surface flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-light-primary text-light-on-primary flex flex-col justify-between p-5 shrink-0">
        <div>
          <div className="flex items-center px-3.5 pb-5 border-b border-light-primary-container">
            <SalamLogo variant="footer" imgClassName="h-16" />
          </div>

          <nav className="flex flex-col gap-1 mt-4">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left font-label text-label-lg transition-colors ${
                  activeTab === item.id
                    ? 'bg-light-secondary text-white'
                    : 'text-light-on-primary/85 hover:bg-light-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {item.id === 'dossiers' && activeTab !== 'dossiers' && unreadAlertsCount > 0 && (
                  <span className="ml-auto px-2 py-0.5 rounded-full bg-white text-light-secondary font-mono text-[11px] font-bold">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-5 mt-6 border-t border-light-primary-container flex flex-col gap-2">
          <Link
            href="/"
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-body-md text-light-on-primary/85 hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              public
            </span>
            <span>Voir le site public</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-body-md text-light-error-container hover:bg-light-error/30 text-left"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Bar with User Initials Avatar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-light-outline-variant px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-title text-sm sm:text-base text-light-primary leading-tight truncate">
              Espace Administrateur
            </p>
            <p className="text-xs text-light-on-surface-variant truncate">
              Bienvenue, {adminUser.fullName || adminUser.login}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  if (activeTab === 'dossiers') return;
                  setNotifMenuOpen((prev) => !prev);
                }}
                aria-expanded={notifMenuOpen}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full border border-light-outline-variant bg-light-surface-container-low/60 text-light-primary hover:bg-light-surface-container flex items-center justify-center transition-colors"
              >
                <span
                  className="material-symbols-outlined leading-none"
                  style={{ fontSize: '20px' }}
                >
                  notifications
                </span>
                {activeTab !== 'dossiers' && unreadAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-secondary text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              {notifMenuOpen && activeTab !== 'dossiers' && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setNotifMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-light-outline-variant shadow-lg p-3.5 space-y-2.5 z-30">
                    <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant/70">
                      <span className="font-title text-sm text-light-primary">
                        Nouvelles demandes
                      </span>
                      <span className="text-[11px] font-mono text-light-secondary font-bold">
                        {unreadAlertsCount}
                      </span>
                    </div>

                    {notifBreakdown.length === 0 ? (
                      <p className="text-xs text-light-on-surface-variant py-3 text-center">
                        Aucune nouvelle demande en attente.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {notifBreakdown.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectTab('dossiers')}
                            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors text-left"
                          >
                            <span className="flex items-center gap-2.5">
                              <img
                                src={item.icon}
                                alt={item.label}
                                className="w-5 h-5 object-contain shrink-0"
                              />
                              <span className="text-xs font-label text-light-primary">
                                {item.label}
                              </span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-light-secondary/15 text-light-secondary font-mono text-[11px] font-bold">
                              {item.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-light-outline-variant/70">
                      <button
                        type="button"
                        onClick={() => handleSelectTab('dossiers')}
                        className="w-full py-1.5 rounded-lg bg-light-primary text-white font-label text-xs hover:bg-light-primary-container transition-colors"
                      >
                        Consulter les demandes →
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen(false);
                  setUserMenuOpen((prev) => !prev);
                }}
                aria-expanded={userMenuOpen}
                aria-label="Menu utilisateur"
                className="flex items-center gap-1.5 rounded-full p-0.5 pr-2 border border-light-outline-variant bg-white hover:border-light-primary transition-colors"
              >
                <span className="w-9 h-9 rounded-full bg-light-primary text-white font-label text-xs font-bold flex items-center justify-center tracking-wide">
                  {userInitials}
                </span>
                <span
                  className="material-symbols-outlined text-light-on-surface-variant leading-none"
                  style={{ fontSize: '18px' }}
                >
                  expand_more
                </span>
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-light-outline-variant shadow-lg p-3 space-y-1.5 z-30">
                    <div className="pb-2.5 mb-1 border-b border-light-outline-variant/70">
                      <p className="font-title text-sm text-light-primary truncate">
                        {adminUser.fullName}
                      </p>
                      <p className="text-xs text-light-on-surface-variant truncate">
                        {ROLE_LABELS[adminUser.role as AdminRole] ?? adminUser.role}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setActiveTab('profile');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-label text-light-primary hover:bg-light-surface-container-low transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        person
                      </span>
                      <span>Mon profil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-label text-light-error hover:bg-light-error-container/40 transition-colors"
                    >
                      <span
                        className="material-symbols-outlined leading-none"
                        style={{ fontSize: '17px' }}
                      >
                        logout
                      </span>
                      <span>Déconnexion</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
        {toast && (
          <div
            role="status"
            className="mb-6 p-3.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg flex items-center justify-between shadow-sm"
          >
            <span>{toast}</span>
            <button type="button" onClick={() => setToast(null)} className="text-sm underline">
              Fermer
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-headline text-headline-lg text-light-primary">
                Tableau de bord Salam Gestion
              </h1>
              <p className="text-body-md text-light-on-surface-variant">
                Pilotez les demandes clients, les contenus du site, les fonctionnalités et les droits d’accès depuis MySQL.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-light-outline-variant p-5">
                <p className="text-label-sm uppercase text-light-on-surface-variant">Dossiers clients</p>
                <p className="font-headline text-display-md text-light-primary mt-1">{dossiers.length}</p>
              </div>
              <div className="bg-white rounded-xl border border-light-outline-variant p-5">
                <p className="text-label-sm uppercase text-light-on-surface-variant">Forfaits Hadj & Omra</p>
                <p className="font-headline text-display-md text-light-secondary mt-1">{packages.length}</p>
              </div>
              <div className="bg-white rounded-xl border border-light-outline-variant p-5">
                <p className="text-label-sm uppercase text-light-on-surface-variant">Destinations & Guides</p>
                <p className="font-headline text-display-md text-light-primary mt-1">
                  {destinations.length} / {guides.length}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-light-outline-variant p-5">
                <p className="text-label-sm uppercase text-light-on-surface-variant">Utilisateurs admin</p>
                <p className="font-headline text-display-md text-light-primary mt-1">{users.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-light-outline-variant p-6">
              <h2 className="font-title text-title-lg text-light-primary mb-3">
                Vos droits d’accès actifs
              </h2>
              <div className="flex flex-wrap gap-2">
                {ALL_PERMISSIONS.filter((p) => hasPermission(currentUser, p.key)).map((perm) => (
                  <span
                    key={perm.key}
                    className="px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-label-sm text-light-primary"
                  >
                    ✓ {perm.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DOSSIERS (EN ATTENTE & REFUSÉES) */}
        {activeTab === 'dossiers' && (
          <AdminDossiersManager
            key="pending"
            viewScope="pending"
            dossiers={dossiers}
            notifications={notifications}
            onDossierUpdated={(updated) =>
              setDossiers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
            }
            onDossierDeleted={(id) =>
              setDossiers((prev) => prev.filter((d) => d.id !== id))
            }
            onNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
            }
            onNotify={notify}
          />
        )}

        {/* DEMANDES ACCEPTÉES */}
        {activeTab === 'accepted' && (
          <AdminDossiersManager
            key="accepted"
            viewScope="accepted"
            dossiers={dossiers}
            notifications={notifications}
            onDossierUpdated={(updated) =>
              setDossiers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
            }
            onDossierDeleted={(id) =>
              setDossiers((prev) => prev.filter((d) => d.id !== id))
            }
            onNotificationsRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
            }
            onNotify={notify}
          />
        )}

        {/* PACKAGES */}
        {activeTab === 'packages' && (
          <div className="space-y-6">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Gestion des forfaits Hadj & Oumrah
            </h1>

            <form
              onSubmit={handleCreatePackage}
              className="bg-white rounded-xl border border-light-outline-variant p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <h2 className="md:col-span-2 font-title text-title-md text-light-primary">
                Ajouter un nouveau forfait
              </h2>
              <input
                required
                placeholder="Titre (ex. Omra Excellence — 15 Jours)"
                value={newPkg.title}
                onChange={(e) => setNewPkg({ ...newPkg, title: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Tarif (ex. 1 650 000 FCFA)"
                value={newPkg.priceLabel}
                onChange={(e) => setNewPkg({ ...newPkg, priceLabel: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                placeholder="Badge (ex. Départ Ramadan 2027)"
                value={newPkg.badge}
                onChange={(e) => setNewPkg({ ...newPkg, badge: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                placeholder="Durée (ex. 14J / 13N)"
                value={newPkg.duration}
                onChange={(e) => setNewPkg({ ...newPkg, duration: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Sous-titre (ex. Hôtels 5★ à 150 m du Haram)"
                value={newPkg.subtitle}
                onChange={(e) => setNewPkg({ ...newPkg, subtitle: e.target.value })}
                className="md:col-span-2 rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary"
                >
                  + Publier le forfait
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-white rounded-xl border border-light-outline-variant p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-label uppercase px-2.5 py-0.5 rounded-full bg-light-surface-container-low text-light-primary">
                        {pkg.badge}
                      </span>
                      <span className="font-mono text-xs text-light-on-surface-variant">{pkg.duration}</span>
                    </div>
                    <h3 className="font-title text-title-lg text-light-primary mt-2">{pkg.title}</h3>
                    <p className="text-body-md text-light-on-surface-variant">{pkg.subtitle}</p>
                    <p className="font-bold text-light-secondary mt-2">{pkg.priceLabel}</p>
                  </div>
                  <div className="pt-3 border-t border-light-outline-variant/60 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleDeletePackage(pkg.id)}
                      className="text-light-error text-sm font-label hover:underline"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DESTINATIONS */}
        {activeTab === 'destinations' && (
          <div className="space-y-6">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Gestion des destinations
            </h1>
            <form
              onSubmit={handleCreateDestination}
              className="bg-white rounded-xl border border-light-outline-variant p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <input
                required
                placeholder="Ville (ex. Dubaï)"
                value={newDest.city}
                onChange={(e) => setNewDest({ ...newDest, city: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Code trajet (ex. BKO → DXB)"
                value={newDest.routeCode}
                onChange={(e) => setNewDest({ ...newDest, routeCode: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Tarif affiché (ex. Dès 460 000 FCFA)"
                value={newDest.priceLabel}
                onChange={(e) => setNewDest({ ...newDest, priceLabel: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Description courte"
                value={newDest.description}
                onChange={(e) => setNewDest({ ...newDest, description: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg"
                >
                  + Ajouter la destination
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {destinations.map((dest) => (
                <div
                  key={dest.id}
                  className="bg-white rounded-xl border border-light-outline-variant p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="font-mono text-xs text-light-secondary">{dest.routeCode}</span>
                    <h3 className="font-title text-title-lg text-light-primary">{dest.city}</h3>
                    <p className="text-body-md text-light-on-surface-variant">{dest.description}</p>
                    <p className="font-bold text-light-primary mt-1">{dest.priceLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDestination(dest.id)}
                    className="text-light-error text-sm font-label hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TESTIMONIALS */}
        {activeTab === 'testimonials' && (
          <div className="space-y-6">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Gestion des témoignages clients
            </h1>
            <form
              onSubmit={handleCreateTestimonial}
              className="bg-white rounded-xl border border-light-outline-variant p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <input
                required
                placeholder="Auteur (ex. Aminata T.)"
                value={newTestimonial.author}
                onChange={(e) => setNewTestimonial({ ...newTestimonial, author: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                placeholder="Contexte (ex. Bamako · Omra)"
                value={newTestimonial.context}
                onChange={(e) => setNewTestimonial({ ...newTestimonial, context: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                placeholder="Date (ex. Déc 2026)"
                value={newTestimonial.dateLabel}
                onChange={(e) => setNewTestimonial({ ...newTestimonial, dateLabel: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <textarea
                required
                rows={3}
                placeholder="Témoignage du client..."
                value={newTestimonial.quote}
                onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })}
                className="md:col-span-3 rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg"
                >
                  + Publier le témoignage
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-xl border border-light-outline-variant p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-body-md italic text-light-on-surface">{t.quote}</p>
                    <p className="text-xs text-light-on-surface-variant mt-2 font-label">
                      {t.author} · {t.context} ({t.dateLabel})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTestimonial(t.id)}
                    className="text-light-error text-sm font-label hover:underline shrink-0"
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GUIDES */}
        {activeTab === 'guides' && (
          <div className="space-y-6">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Gestion des guides pratiques
            </h1>
            <form
              onSubmit={handleCreateGuide}
              className="bg-white rounded-xl border border-light-outline-variant p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <input
                required
                placeholder="Catégorie (ex. Visas, Hadj & Oumrah, Billetterie)"
                value={newGuide.category}
                onChange={(e) => setNewGuide({ ...newGuide, category: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <input
                required
                placeholder="Titre du guide"
                value={newGuide.title}
                onChange={(e) => setNewGuide({ ...newGuide, title: e.target.value })}
                className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <textarea
                required
                rows={2}
                placeholder="Résumé court affiché sur la carte..."
                value={newGuide.excerpt}
                onChange={(e) => setNewGuide({ ...newGuide, excerpt: e.target.value })}
                className="md:col-span-2 rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
              />
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg"
                >
                  + Publier le guide
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {guides.map((g) => (
                <div
                  key={g.id}
                  className="bg-white rounded-xl border border-light-outline-variant p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-label uppercase text-light-secondary">{g.category}</span>
                    <h3 className="font-title text-title-md text-light-primary">{g.title}</h3>
                    <p className="text-body-md text-light-on-surface-variant">{g.excerpt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteGuide(g.id)}
                    className="text-light-error text-sm font-label hover:underline shrink-0"
                  >
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* USERS & RBAC */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-headline text-headline-lg text-light-primary">
                Utilisateurs & Gestion des droits d’accès
              </h1>
              <p className="text-body-md text-light-on-surface-variant">
                Créez des comptes collaborateurs et contrôlez précisément leurs permissions sur chaque module.
              </p>
            </div>

            <form
              onSubmit={handleCreateUser}
              className="bg-white rounded-xl border border-light-outline-variant p-6 space-y-4"
            >
              <h2 className="font-title text-title-md text-light-primary">
                Créer un nouvel utilisateur
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Identifiant (login)"
                  value={newUser.login}
                  onChange={(e) => setNewUser({ ...newUser, login: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
                />
                <input
                  required
                  type="password"
                  placeholder="Mot de passe (min 6 car.)"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
                />
                <input
                  required
                  placeholder="Nom complet"
                  value={newUser.fullName}
                  onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
                />
                <input
                  type="email"
                  placeholder="E-mail (optionnel)"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => handleRolePresetChange(e.target.value as AdminRole)}
                  className="rounded-md border border-light-outline-variant px-3.5 py-2 text-body-md"
                >
                  {(Object.keys(ROLE_LABELS) as AdminRole[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="font-label text-label-sm uppercase text-light-on-surface-variant mb-2">
                  Permissions attribuées
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-start gap-2 p-2.5 rounded-lg border border-light-outline-variant/80 bg-light-surface-container-low cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={newUser.permissions.includes(perm.key)}
                        onChange={() => toggleNewUserPerm(perm.key)}
                        className="mt-1"
                      />
                      <span className="text-sm">
                        <strong className="block text-light-on-surface">{perm.label}</strong>
                        <span className="text-xs text-light-on-surface-variant">{perm.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-light-primary text-white font-label text-label-lg hover:bg-light-primary-container"
              >
                + Créer l’utilisateur
              </button>
            </form>

            <div className="space-y-4">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="bg-white rounded-xl border border-light-outline-variant p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-title text-title-md text-light-primary">{u.fullName}</span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-light-surface-container-low">
                          @{u.login}
                        </span>
                        <span className="text-xs font-label px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary">
                          {ROLE_LABELS[u.role as AdminRole] ?? u.role}
                        </span>
                        <span
                          className={`text-xs font-label px-2 py-0.5 rounded-full ${
                            u.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {u.isActive ? 'Actif' : 'Désactivé'}
                        </span>
                      </div>
                      {u.email && <p className="text-xs text-light-on-surface-variant mt-0.5">{u.email}</p>}
                    </div>

                    {u.login !== 'admin' && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleUserActive(u)}
                          className="text-sm font-label text-light-primary hover:underline"
                        >
                          {u.isActive ? 'Désactiver' : 'Activer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="text-sm font-label text-light-error hover:underline"
                        >
                          Supprimer
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-light-outline-variant/60">
                    {ALL_PERMISSIONS.map((perm) => {
                      const granted = hasPermission(u, perm.key);
                      const locked = u.role === 'SUPER_ADMIN';
                      return (
                        <button
                          key={perm.key}
                          type="button"
                          disabled={locked}
                          onClick={() => handleToggleUserPerm(u, perm.key)}
                          className={`px-3 py-1 rounded-full text-xs font-label border transition-colors ${
                            granted
                              ? 'bg-light-primary text-white border-light-primary'
                              : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'
                          } ${locked ? 'opacity-80 cursor-not-allowed' : ''}`}
                        >
                          {granted ? '✓ ' : '+ '}
                          {perm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & FEATURES */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-headline text-headline-lg text-light-primary">
                Fonctionnalités & Paramètres du site
              </h1>
              <p className="text-body-md text-light-on-surface-variant">
                Activez ou désactivez les modules du site public et mettez à jour les informations générales.
              </p>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-xl border border-light-outline-variant p-6 space-y-6"
            >
              <div>
                <h2 className="font-title text-title-md text-light-primary mb-3">
                  Activation des fonctionnalités
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {settings
                    .filter((s) => s.category === 'features')
                    .map((s) => {
                      const enabled = s.value === 'true';
                      return (
                        <label
                          key={s.key}
                          className="flex items-center justify-between p-3.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low cursor-pointer"
                        >
                          <span className="font-label text-body-md text-light-on-surface">{s.label}</span>
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(e) =>
                              setSettings((prev) =>
                                prev.map((item) =>
                                  item.key === s.key
                                    ? { ...item, value: e.target.checked ? 'true' : 'false' }
                                    : item
                                )
                              )
                            }
                            className="h-5 w-5 accent-light-primary"
                          />
                        </label>
                      );
                    })}
                </div>
              </div>

              <div>
                <h2 className="font-title text-title-md text-light-primary mb-3">
                  Coordonnées & Contenus généraux
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {settings
                    .filter((s) => s.category !== 'features')
                    .map((s) => (
                      <label key={s.key} className="flex flex-col gap-1.5">
                        <span className="font-label text-label-lg text-light-on-surface">{s.label}</span>
                        <input
                          type="text"
                          value={s.value}
                          onChange={(e) =>
                            setSettings((prev) =>
                              prev.map((item) =>
                                item.key === s.key ? { ...item, value: e.target.value } : item
                              )
                            )
                          }
                          className="rounded-md border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-body-md"
                        />
                      </label>
                    ))}
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-light-secondary text-white font-label text-label-lg hover:bg-light-tertiary"
              >
                Enregistrer les paramètres
              </button>
            </form>
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-2xl">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-light-primary text-white font-headline text-2xl font-bold flex items-center justify-center shadow-sm">
                {userInitials}
              </div>
              <div>
                <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-primary">
                  Mon profil administrateur
                </h1>
                <p className="text-sm text-light-on-surface-variant">
                  <span className="font-mono">@{adminUser.login}</span> ·{' '}
                  {ROLE_LABELS[adminUser.role as AdminRole] ?? adminUser.role}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-xl border border-light-outline-variant p-6 space-y-5 shadow-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs text-light-on-surface">Nom complet *</span>
                  <input
                    required
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-3.5 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-xs text-light-on-surface">
                    Adresse e-mail (optionnel)
                  </span>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    placeholder="admin@salam-sarl.ml"
                    className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-3.5 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-light-outline-variant/60 space-y-3">
                <p className="font-label text-xs uppercase text-light-on-surface-variant">
                  Changer le mot de passe (optionnel)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs text-light-on-surface">
                      Mot de passe actuel
                    </span>
                    <input
                      type="password"
                      value={profileForm.currentPassword}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, currentPassword: e.target.value })
                      }
                      placeholder="••••••••"
                      className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-3.5 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-xs text-light-on-surface">
                      Nouveau mot de passe (min. 6 car.)
                    </span>
                    <input
                      type="password"
                      minLength={6}
                      value={profileForm.newPassword}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, newPassword: e.target.value })
                      }
                      placeholder="••••••••"
                      className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 px-3.5 py-2 text-sm focus:bg-white focus:border-light-primary focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-full bg-light-primary text-white font-label text-sm hover:bg-light-primary-container disabled:opacity-50 transition-colors"
                >
                  {savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}
                </button>
              </div>
            </form>
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
