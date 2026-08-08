'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleFavoriteAction } from '../app/actions/favorites';
import { useUser } from '../providers/UserProvider';

export default function FavoriteButton({ videoId, initialFavorited }) {
  const { user } = useUser();
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    if (!user) {
      router.push('/login');
      return;
    }
    // Optimiste : l'UI change immédiatement, on annule seulement en cas d'échec réseau réel
    const next = !favorited;
    setFavorited(next);
    startTransition(async () => {
      try {
        await toggleFavoriteAction(videoId, next);
      } catch {
        setFavorited(!next);
      }
    });
  };

  return (
    <button
      onClick={toggle}
      disabled={isPending}
      aria-pressed={favorited}
      className={`flex items-center gap-2 text-sm font-medium px-4 py-2 rounded border transition-colors disabled:opacity-60 ${
        favorited ? 'bg-white text-black border-white' : 'bg-transparent text-white border-white/30 hover:border-white/60'
      }`}
    >
      <span>{favorited ? '✓' : '+'}</span>
      Ma Liste
    </button>
  );
}
