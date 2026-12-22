import { redirect } from 'next/navigation';
import { getCurrentAdmin, serializeUser } from '@/lib/auth';
import { FULL_DOSSIER_INCLUDE, formatFullDossier } from '@/lib/dossiers';
import { hasPermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function SalamGestionDashboardPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect('/salam-gestion');
  }

  const [dossiers, notifications, users, packages, destinations, testimonials, guides, settings] =
    await Promise.all([
      hasPermission(admin, 'manage_dossiers')
        ? prisma.dossier.findMany({
            include: FULL_DOSSIER_INCLUDE,
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve([]),
      hasPermission(admin, 'manage_dossiers')
        ? prisma.notification.findMany({
            where: { recipientType: 'ADMIN' },
            orderBy: { createdAt: 'desc' },
            take: 40,
          })
        : Promise.resolve([]),
      hasPermission(admin, 'manage_users')
        ? prisma.user.findMany({ orderBy: { createdAt: 'asc' } })
        : Promise.resolve([]),
      hasPermission(admin, 'manage_packages')
        ? prisma.omraPackage.findMany({ orderBy: { createdAt: 'desc' } })
        : Promise.resolve([]),
      hasPermission(admin, 'manage_destinations')
        ? prisma.destination.findMany()
        : Promise.resolve([]),
      hasPermission(admin, 'manage_testimonials')
        ? prisma.testimonial.findMany()
        : Promise.resolve([]),
      hasPermission(admin, 'manage_guides')
        ? prisma.guideArticle.findMany()
        : Promise.resolve([]),
      hasPermission(admin, 'manage_settings')
        ? prisma.siteSetting.findMany({ orderBy: [{ category: 'asc' }, { key: 'asc' }] })
        : Promise.resolve([]),
    ]);

  return (
    <AdminDashboard
      currentUser={admin}
      initialDossiers={dossiers.map(formatFullDossier)}
      initialNotifications={notifications.map((n) => ({
        id: n.id,
        dossierId: n.dossierId,
        recipientType: n.recipientType,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      }))}
      initialUsers={users.map(serializeUser)}
      initialPackages={packages.map((p) => ({
        id: p.id,
        badge: p.badge,
        badgeVariant: p.badgeVariant,
        title: p.title,
        duration: p.duration,
        subtitle: p.subtitle,
        priceLabel: p.priceLabel,
        imageUrl: p.imageUrl,
      }))}
      initialDestinations={destinations.map((d) => ({
        id: d.id,
        city: d.city,
        routeCode: d.routeCode,
        description: d.description,
        priceLabel: d.priceLabel,
        imageUrl: d.imageUrl,
      }))}
      initialTestimonials={testimonials.map((t) => ({
        id: t.id,
        quote: t.quote,
        author: t.author,
        context: t.context,
        dateLabel: t.dateLabel,
      }))}
      initialGuides={guides.map((g) => ({
        id: g.id,
        category: g.category,
        title: g.title,
        excerpt: g.excerpt,
        readTime: g.readTime,
      }))}
      initialSettings={settings.map((s) => ({
        key: s.key,
        value: s.value,
        label: s.label,
        category: s.category,
      }))}
    />
  );
}
