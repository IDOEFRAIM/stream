'use client';

import { useEffect, useRef, useState } from 'react';
import VideoPlayer from './VideoPlayer';
import { trackAd } from '../lib/adTracking';
import { detectConnectionType } from '../lib/connectionType';

const SKIP_AFTER_SECONDS = 5;

// Enveloppe VideoPlayer : intercepte la lecture pour diffuser un spot
// pre-roll si une campagne active cible cette catégorie, puis bascule sur le
// vrai contenu. Si aucune pub n'est disponible (ou en cas d'échec réseau),
// on saute directement au contenu — un pre-roll ne doit jamais bloquer la
// vidéo principale.
export default function PrerollAdPlayer({ videoId, category, src, poster }) {
  const [phase, setPhase] = useState('loading'); // loading | ad | content
  const [ad, setAd] = useState(null);
  const [muted, setMuted] = useState(true);
  const [remaining, setRemaining] = useState(SKIP_AFTER_SECONDS);
  const [canSkip, setCanSkip] = useState(false);
  const videoRef = useRef(null);
  const impressionSent = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const connectionType = detectConnectionType();
    const qs = new URLSearchParams({
      type: 'preroll',
      placement: 'preroll',
      category,
      ...(connectionType && { connectionType }),
    });

    fetch(`/api/ads?${qs}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data) {
          setAd(data);
          setPhase('ad');
        } else {
          setPhase('content');
        }
      })
      .catch(() => !cancelled && setPhase('content'));

    return () => {
      cancelled = true;
    };
  }, [category]);

  useEffect(() => {
    if (phase !== 'ad') return;
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setCanSkip(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const handleAdPlay = () => {
    if (!impressionSent.current && ad) {
      impressionSent.current = true;
      trackAd(ad.id, { type: 'impression', videoId, placement: 'preroll' });
    }
  };

  const handleAdClick = () => {
    trackAd(ad.id, { type: 'click', videoId, placement: 'preroll' });
    window.open(ad.clickThroughUrl, '_blank', 'noopener,noreferrer');
  };

  const skipToContent = () => setPhase('content');

  if (phase === 'loading') {
    return <div className="w-full aspect-video bg-black rounded-lg animate-pulse" />;
  }

  if (phase === 'content') {
    return <VideoPlayer videoId={videoId} src={src} poster={poster} />;
  }

  // phase === 'ad'
  return (
    <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        src={ad.mediaUrl}
        autoPlay
        muted={muted}
        playsInline
        onPlay={handleAdPlay}
        onEnded={skipToContent}
        onClick={handleAdClick}
        className="w-full h-full cursor-pointer"
      />

      <span className="absolute top-2 left-2 bg-black/70 text-[11px] px-2 py-1 rounded text-neutral-300">
        Publicité
      </span>

      <button
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? 'Activer le son' : 'Couper le son'}
        className="absolute top-2 right-2 bg-black/70 text-white text-sm h-8 w-8 rounded-full flex items-center justify-center"
      >
        {muted ? '🔇' : '🔊'}
      </button>

      <div className="absolute bottom-3 right-3">
        {canSkip ? (
          <button
            onClick={skipToContent}
            className="bg-white/90 hover:bg-white text-black text-xs font-semibold px-3 py-2 rounded flex items-center gap-1"
          >
            Passer la pub ⏭
          </button>
        ) : (
          <span className="bg-black/70 text-neutral-300 text-xs px-3 py-2 rounded">
            Passage possible dans {remaining}s
          </span>
        )}
      </div>
    </div>
  );
}
