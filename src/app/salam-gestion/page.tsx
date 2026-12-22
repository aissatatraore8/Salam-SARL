import { redirect } from 'next/navigation';
import { getCurrentAdmin } from '@/lib/auth';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function SalamGestionLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) {
    redirect('/salam-gestion/dashboard');
  }

  return <AdminLoginForm />;
}
