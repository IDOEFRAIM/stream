'use client';

import { useEffect, useState } from 'react';
import { downloadVideoForOffline, isVideoDownloaded, removeDownloadedVideo } from '../lib/offlineDownload';
import { registerShareAction } from '../app/actions/video';
import FavoriteButton from './FavoriteButton';

// Bloc d'interaction sociale pensé pour le contexte ouest-africain : partage
// WhatsApp en un tap (canal de partage dominant dans la région) et
// téléchargement pour consultation hors-ligne, regroupés au même endroit
// sous le lecteur — c'est là que l'intention de "garder/partager" se joue.
export default function SocialActionsBar({ video, initialFavorited }) {
  const [downloadState, setDownloadState] = useState('checking'); // checking | idle | downloading | done | error
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    isVideoDownloaded(video.id).then((yes) => setDownloadState(yes ? 'done' : 'idle'));
  }, [video.id]);

  const handleShare = () => {
    registerShareAction(video.id);
    const shareUrl = `${window.location.origin}/watch/${video.id}`;
    const text = `🎬 "${video.title}" — à regarder sur StreamWA\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDownload = async () => {
    setDownloadState('downloading');
    setProgress(0);
    try {
      await downloadVideoForOffline(video, setProgress);
      setDownloadState('done');
    } catch {
      setDownloadState('error');
    }
  };

  const handleRemove = async () => {
    await removeDownloadedVideo(video.id);
    setDownloadState('idle');
  };

  return (
    <div className="flex flex-wrap items-center gap-2 mt-4">
      <button
        onClick={handleShare}
        className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded bg-[#25D366] text-black hover:brightness-95"
      >
        <span aria-hidden>💬</span> Partager sur WhatsApp
      </button>

      <FavoriteButton videoId={video.id} initialFavorited={initialFavorited} />

      {downloadState === 'idle' && (
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded border border-white/30 text-white hover:border-white/60"
        >
          ⬇ Télécharger ({video.renditions?.find((r) => r.label === '360p') ? '360p' : 'qualité dispo'})
        </button>
      )}

      {downloadState === 'downloading' && (
        <div className="flex items-center gap-2 text-sm px-4 py-2 rounded border border-white/20 text-neutral-300">
          <div className="h-3 w-24 bg-neutral-800 rounded overflow-hidden">
            <div className="h-full bg-red-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
          {progress}%
        </div>
      )}

      {downloadState === 'done' && (
        <button
          onClick={handleRemove}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded bg-green-600/15 text-green-400 border border-green-600/30"
        >
          ✓ Disponible hors-ligne — retirer
        </button>
      )}

      {downloadState === 'error' && (
        <button
          onClick={handleDownload}
          className="text-sm font-medium px-4 py-2 rounded border border-red-500/40 text-red-400"
        >
          Échec du téléchargement — réessayer
        </button>
      )}
    </div>
  );
}
