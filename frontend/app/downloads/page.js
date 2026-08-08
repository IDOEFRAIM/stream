'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { listDownloadedVideos, removeDownloadedVideo } from '../../lib/offlineDownload';

// Page 100% client : la Cache Storage API n'existe que dans le navigateur,
// rien à faire côté serveur ici — pas de Server Component possible.
export default function DownloadsPage() {
  const [downloads, setDownloads] = useState(null); // null = chargement

  const refresh = () => listDownloadedVideos().then(setDownloads);

  useEffect(() => {
    refresh();
  }, []);

  const handleRemove = async (id) => {
    await removeDownloadedVideo(id);
    refresh();
  };

  return (
    <main className="px-4 sm:px-8 py-6">
      <h1 className="text-xl font-bold mb-1">Mes téléchargements</h1>
      <p className="text-xs text-neutral-500 mb-4">
        Stockés sur cet appareil, dans ce navigateur — regardez-les sans consommer de data.
      </p>

      {downloads === null && <p className="text-sm text-neutral-500">Chargement...</p>}

      {downloads?.length === 0 && (
        <p className="text-sm text-neutral-500">
          Aucun téléchargement. Sur une vidéo, utilisez le bouton "Télécharger" pour la garder hors-ligne.
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {downloads?.map((item) => (
          <div key={item.id} className="rounded-lg overflow-hidden bg-neutral-900">
            <Link href={`/watch/${item.id}`} className="block relative aspect-video bg-neutral-800">
              {item.thumbnailUrl && (
                <Image src={item.thumbnailUrl} alt={item.title} fill className="object-cover" />
              )}
              <span className="absolute bottom-1 right-1 bg-black/85 text-[10px] px-1.5 py-0.5 rounded">
                {item.quality}
              </span>
            </Link>
            <div className="p-2">
              <p className="text-sm font-medium line-clamp-2">{item.title}</p>
              <button
                onClick={() => handleRemove(item.id)}
                className="text-xs text-red-400 hover:text-red-300 mt-1.5"
              >
                Retirer
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
