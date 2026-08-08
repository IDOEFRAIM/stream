'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

// Overlay plein écran, défilement vertical natif (`scroll-snap-type: y
// mandatory`) : aucune librairie de gestes tactiles, aucun calcul manuel de
// swipe — le navigateur gère nativement l'inertie et la fluidité, ce qui
// est à la fois plus léger et plus fluide qu'une implémentation JS "maison"
// sur un smartphone d'entrée de gamme. Une seule vidéo lit à la fois
// (IntersectionObserver), les autres restent en pause pour ne pas bufferiser
// plusieurs flux simultanément.
export default function ImmersiveReelsViewer({ teasers, initialIndex, onClose }) {
  const containerRef = useRef(null);
  const sectionRefs = useRef(new Map());
  const [mutedId, setMutedId] = useState('all');

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const target = sectionRefs.current.get(teasers[initialIndex]?._id);
    target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target.querySelector('video');
          if (!video) return;
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            video.currentTime = 0;
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { root: containerRef.current, threshold: [0, 0.6, 1] }
    );

    sectionRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [teasers]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleMute = (id) => setMutedId((prev) => (prev === id ? 'all' : id));

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <button
        onClick={onClose}
        aria-label="Fermer"
        className="absolute top-4 right-4 z-10 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
      >
        ✕
      </button>

      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-row"
        style={{ scrollSnapType: 'y mandatory' }}
      >
        {teasers.map((teaser) => (
          <section
            key={teaser._id}
            ref={(el) => {
              if (el) sectionRefs.current.set(teaser._id, el);
              else sectionRefs.current.delete(teaser._id);
            }}
            className="relative h-full w-full snap-start flex items-center justify-center"
            style={{ scrollSnapAlign: 'start' }}
          >
            <video
              src={teaser.mediaUrl}
              poster={teaser.thumbnailUrl}
              muted={mutedId !== teaser._id}
              loop
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40 pointer-events-none" />

            <button
              onClick={() => toggleMute(teaser._id)}
              aria-label="Son"
              className="absolute top-4 left-4 h-9 w-9 rounded-full bg-white/10 text-white flex items-center justify-center"
            >
              {mutedId === teaser._id ? '🔊' : '🔇'}
            </button>

            <div className="absolute bottom-8 left-0 right-0 px-6 text-center">
              <span className="text-[11px] uppercase tracking-wide text-red-500 font-semibold">
                {teaser.video.category}
              </span>
              <h3 className="text-lg font-bold mt-1">{teaser.video.title}</h3>
              {teaser.video.description && (
                <p className="text-xs text-neutral-300 mt-1 line-clamp-2 max-w-sm mx-auto">
                  {teaser.video.description}
                </p>
              )}
              <Link
                href={`/watch/${teaser.video._id}`}
                className="mt-4 inline-block bg-white text-black text-sm font-semibold px-5 py-2.5 rounded-full"
              >
                ▶ Regarder le film complet
              </Link>
            </div>

            <p className="absolute bottom-2 right-3 text-[10px] text-neutral-500">
              Glissez pour découvrir d'autres films
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
