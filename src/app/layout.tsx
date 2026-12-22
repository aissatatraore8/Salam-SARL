import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Salam SARL — Agence de Voyage | Billetterie, Hajj & Omra',
  description:
    "Avec Salam SARL, réservez vos vols internationaux au meilleur tarif et préparez votre Hajj ou votre Omra avec un accompagnement complet, de la demande de visa jusqu'au retour.",
  icons: {
    icon: '/images/salam-logo.png',
    apple: '/images/salam-logo.png',
  },
  openGraph: {
    title: 'Salam SARL — Agence de Voyage | Billetterie, Hajj & Omra',
    description: 'Billetterie internationale, Hadj & Oumrah, Visas et Hôtels depuis Bamako, Mali.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant:wght@600;700&family=Lato:wght@400;700&family=Red+Hat+Mono:wght@500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
