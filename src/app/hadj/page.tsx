import { HadjLandingPage, type HadjPageSettings } from '@/components/HadjLandingPage';
import { OMRA_PACKAGES } from '@/data/salamData';
import { getCurrentClient } from '@/lib/clientAuth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function HadjPage() {
  const currentClient = await getCurrentClient();

  let settingsMap: Record<string, string> = {};
  try {
    const rows = await prisma.siteSetting.findMany({
      where: { category: { in: ['hadj', 'contact'] } },
    });
    settingsMap = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  } catch (error) {
    console.error('Fallback to default Hadj settings:', error);
  }

  const settings: HadjPageSettings = {
    season: settingsMap.hadj_season || 'Hadj 2027',
    destination: settingsMap.hadj_destination || 'La Mecque et Médine',
    period: settingsMap.hadj_period || 'Dates à confirmer (Dhu al-Hijjah 1448)',
    duration: settingsMap.hadj_duration || 'Selon le programme officiel (env. 21 à 25 jours)',
    departure: settingsMap.hadj_departure || 'Bamako (Aéroport Modibo Keïta)',
    price: settingsMap.hadj_price || '3 600 000 FCFA',
    deposit: settingsMap.hadj_deposit || "1 000 000 FCFA à l'inscription",
    paymentDeadline:
      settingsMap.hadj_payment_deadline || 'Solde complet au plus tard 45 jours avant le départ',
    agencyPhone: settingsMap.agency_phone || '+223 76 00 00 00',
  };

  return (
    <HadjLandingPage
      currentClient={currentClient}
      packages={OMRA_PACKAGES}
      settings={settings}
    />
  );
}
