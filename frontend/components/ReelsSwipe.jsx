'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import ImmersiveReelsViewer from './ImmersiveReelsViewer';
import { useDataSaver } from '../providers/DataSaverProvider';

// Rangée d'aperçu horizontale (façon carrousel) servant de point d'entrée :
// taper une carte ouvre le vrai mode immersif plein écran en swipe vertical
// (ImmersiveReelsViewer). Cohabite avec le reste du feed (hero + carrousels)
// plutôt qu'un takeover plein écran imposé dès le chargement de l'accueil.
// Seule la carte réellement visible lit sa vidéo — décisif pour la data.
export default function ReelsSwipe({ teasers }) {
  const { enabled: dataSaver } = useDataSaver();
  const containerRef = useRef(null);
  // Map plutôt que tableau : le ref callback de React peut être rappelé
  // plusieurs fois par re-render, un push() dupliquerait les entrées.
  const cardRefs = useRef(new Map());
  const [mutedId, setMutedId] = useState('all'); // 'all' = tout muet par défaut (autoplay navigateur)
  const [immersiveIndex, setImmersiveIndex] = useState(null);

  // En mode économie de données, la rangée d'aperçu n'autoplaie plus aucune
  // vidéo (juste l'affiche statique) : c'est l'action explicite d'ouvrir le
  // mode immersif qui autorise alors la lecture — jamais de vidéo qui se
  // met à bufferiser toute seule pendant qu'on scrolle l'accueil.
  useEffect(() => {
    if (dataSaver) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target.querySelector('video');
          if (!video) return;
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { root: containerRef.current, threshold: [0, 0.6, 1] }
    );

    cardRefs.current.forEach((card) => card && observer.observe(card));
    return () => observer.disconnect();
  }, [teasers, dataSaver]);

  if (!teasers?.length) return null;

  const toggleMute = (id) => setMutedId((prev) => (prev === id ? 'all' : id));

  return (
    <section className="mt-6">
      <h2 className="text-base sm:text-lg font-semibold px-4 sm:px-8 mb-2">Découvrir en un swipe</h2>
      <div
        ref={containerRef}
        className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-row px-4 sm:px-8 pb-1"
      >
        {teasers.map((teaser, index) => (
          <div
            key={teaser._id}
            role="button"
            tabIndex={0}
            onClick={() => setImmersiveIndex(index)}
            onKeyDown={(e) => e.key === 'Enter' && setImmersiveIndex(index)}
            ref={(el) => {
              if (el) cardRefs.current.set(teaser._id, el);
              else cardRefs.current.delete(teaser._id);
            }}
            className="relative shrink-0 w-[62vw] sm:w-64 aspect-[9/16] snap-start rounded-xl overflow-hidden bg-neutral-900 cursor-pointer"
          >
            {dataSaver ? (
              teaser.thumbnailUrl ? (
                <Image src={teaser.thumbnailUrl} alt={teaser.video.title} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-neutral-800" />
              )
            ) : (
              <video
                src={teaser.mediaUrl}
                poster={teaser.thumbnailUrl}
                muted={mutedId !== teaser._id}
                loop
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent pointer-events-none" />

            {dataSaver ? (
              <span className="absolute top-2 right-2 bg-red-600/90 text-[10px] font-medium px-2 py-1 rounded">
                Éco. data
              </span>
            ) : (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMute(teaser._id);
                }}
                aria-label="Son"
                className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/60 text-white text-sm flex items-center justify-center"
              >
                {mutedId === teaser._id ? '🔊' : '🔇'}
              </span>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-3">
              <span className="text-[10px] uppercase tracking-wide text-red-500 font-semibold">
                {teaser.video.category}
              </span>
              <h3 className="text-sm font-semibold line-clamp-2 mt-0.5">{teaser.video.title}</h3>
              <Link
                href={`/watch/${teaser.video._id}`}
                onClick={(e) => e.stopPropagation()}
                className="mt-2 inline-block bg-white text-black text-xs font-semibold px-3 py-1.5 rounded"
              >
                ▶ Film complet
              </Link>
            </div>
          </div>
        ))}
      </div>

      {immersiveIndex !== null && (
        <ImmersiveReelsViewer
          teasers={teasers}
          initialIndex={immersiveIndex}
          onClose={() => setImmersiveIndex(null)}
        />
      )}
    </section>
  );
}
