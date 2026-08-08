'use client';

import { useEffect, useRef, useState } from 'react';
import { trackAd } from '../lib/adTracking';
import { detectConnectionType } from '../lib/connectionType';
import { useDataSaver } from '../providers/DataSaverProvider';

// Bannière discrète insérée entre les carrousels (accueil) ou autour du
// lecteur (watch page). Ne rend rien si aucune campagne active ne cible cet
// emplacement — jamais d'espace vide/placeholder qui casserait la mise en page.
export default function BannerAd({ placement, category = '' }) {
  const { enabled: dataSaver, hydrated } = useDataSaver();
  const [ad, setAd] = useState(undefined); // undefined = chargement, null = pas de pub
  const ref = useRef(null);
  const impressionSent = useRef(false);

  useEffect(() => {
    // Élément "lourd" au sens du mode économie de données : une image dont
    // la seule fonction est commerciale, jamais indispensable au contenu —
    // on ne la télécharge même pas (pas de fetch du tout) si l'utilisateur
    // a activé l'économie de données.
    if (!hydrated || dataSaver) return undefined;

    let cancelled = false;
    const connectionType = detectConnectionType();
    const qs = new URLSearchParams({
      type: 'banner',
      placement,
      ...(category && { category }),
      ...(connectionType && { connectionType }),
    });

    fetch(`/api/ads?${qs}`)
      .then((res) => res.json())
      .then((data) => !cancelled && setAd(data))
      .catch(() => !cancelled && setAd(null));

    return () => {
      cancelled = true;
    };
  }, [placement, category, dataSaver, hydrated]);

  // Ne compte une impression que si la bannière est réellement visible à
  // l'écran (pas juste présente dans le DOM hors-viewport).
  useEffect(() => {
    if (!ad || !ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !impressionSent.current) {
          impressionSent.current = true;
          trackAd(ad.id, { type: 'impression', placement });
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ad, placement]);

  if (!ad) return null;

  const handleClick = () => trackAd(ad.id, { type: 'click', placement });

  return (
    <div ref={ref} className="px-4 sm:px-8 my-4">
      <a
        href={ad.clickThroughUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={handleClick}
        className="block relative rounded-lg overflow-hidden bg-neutral-900"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.mediaUrl} alt={ad.title} loading="lazy" className="w-full h-auto max-h-40 object-cover" />
        <span className="absolute top-1 left-1 bg-black/70 text-[10px] px-1.5 py-0.5 rounded text-neutral-300">
          Publicité
        </span>
      </a>
    </div>
  );
}
