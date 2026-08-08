import './globals.css';
import AppProviders from '../providers/AppProviders';
import Navbar from '../components/Navbar';
import ServiceWorkerRegistrar from '../components/ServiceWorkerRegistrar';
import { getCurrentUser } from '../lib/session';

export const metadata = {
  title: { default: 'StreamWA — Streaming vidéo pour l\'Afrique de l\'Ouest', template: '%s — StreamWA' },
  description: 'Films, séries et vidéos en streaming adaptatif, optimisé pour les connexions mobiles.',
};

export const viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
};

// Pas de webfont custom chargée : la pile système (Tailwind `font-sans` par
// défaut) évite un téléchargement de police supplémentaire — non négociable
// sur des forfaits data limités.
export default async function RootLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col">
        <AppProviders initialUser={user ? { name: user.name, email: user.email, role: user.role } : null}>
          <ServiceWorkerRegistrar />
          <Navbar />
          <div className="flex-1">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}
