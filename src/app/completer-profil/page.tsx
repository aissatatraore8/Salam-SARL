import { redirect } from 'next/navigation';
import { getCurrentClient } from '@/lib/clientAuth';
import { CompleteProfileForm } from '@/components/CompleteProfileForm';

export const dynamic = 'force-dynamic';

export default async function CompleterProfilPage() {
  const client = await getCurrentClient();
  if (!client) {
    redirect('/');
  }

  return <CompleteProfileForm client={client} />;
}
