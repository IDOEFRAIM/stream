'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUser } from '../providers/UserProvider';
import { logoutAction } from '../app/actions/auth';
import DataSaverToggle from './DataSaverToggle';

export default function Navbar() {
  const { user, setUser } = useUser();
  const router = useRouter();

  const handleLogout = async () => {
    await logoutAction();
    setUser(null);
    router.push('/');
    router.refresh(); // resynchronise les Server Components avec le cookie supprimé
  };

  return (
    <header className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur border-b border-white/10 px-4 sm:px-8 py-3 flex items-center justify-between">
      <Link href="/" className="text-lg font-extrabold tracking-tight text-red-500">
        StreamWA
      </Link>

      <div className="flex items-center gap-3">
        {user && (
          <Link href="/my-list" className="hidden sm:inline text-xs text-neutral-400 hover:text-white">
            Ma Liste
          </Link>
        )}
        <Link href="/downloads" className="hidden sm:inline text-xs text-neutral-400 hover:text-white">
          Téléchargements
        </Link>
        <Link href="/advertise" className="hidden md:inline text-xs text-neutral-400 hover:text-white">
          Annoncez
        </Link>
        <Link href="/producers/apply" className="hidden md:inline text-xs text-neutral-400 hover:text-white">
          Producteurs
        </Link>
        <DataSaverToggle />

        {user?.role === 'admin' && (
          <Link
            href="/admin"
            className="text-xs font-medium text-neutral-100 bg-red-600/20 border border-red-600/40 hover:bg-red-600/30 px-3 py-1.5 rounded"
          >
            Command Center
          </Link>
        )}

        {user ? (
          <button onClick={handleLogout} className="text-xs text-neutral-300 hover:text-white">
            Déconnexion
          </button>
        ) : (
          <Link href="/login" className="text-xs font-medium text-neutral-100 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded">
            Connexion
          </Link>
        )}
      </div>
    </header>
  );
}
