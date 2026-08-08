'use client';

import { useState, useTransition } from 'react';
import { moderateVideoAction } from '../app/admin/content/actions';
import VideoMetadataModal from './VideoMetadataModal';

const STATUS_STYLES = {
  uploading: 'bg-neutral-500/15 text-neutral-400',
  processing: 'bg-blue-500/15 text-blue-400',
  ready: 'bg-green-500/15 text-green-400',
  failed: 'bg-red-500/15 text-red-400',
};

const MODERATION_CATEGORIES = [
  { value: 'copyright', label: 'Droits d\'auteur' },
  { value: 'inadequation_culturelle_legale', label: 'Inadéquation culturelle/légale' },
  { value: 'qualite_technique', label: 'Qualité technique insuffisante' },
];

export default function VideoModerationRow({ video }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [suspendForm, setSuspendForm] = useState(false);
  const [category, setCategory] = useState(MODERATION_CATEGORIES[0].value);
  const [reason, setReason] = useState('');
  const [showMetadata, setShowMetadata] = useState(false);
  const suspended = video.moderation?.suspended;

  const act = (nextSuspended, cat = null, reasonText = '') => {
    setError('');
    startTransition(async () => {
      try {
        await moderateVideoAction(video._id, nextSuspended, cat, reasonText);
        setSuspendForm(false);
        setReason('');
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <>
      <tr className="border-b border-white/5 align-top">
        <td className="py-3 pr-4">
          <p className="text-sm font-medium">{video.title}</p>
          {suspended && (
            <p className="text-xs text-red-400 mt-0.5">
              {MODERATION_CATEGORIES.find((c) => c.value === video.moderation?.category)?.label || 'Motif'} :{' '}
              {video.moderation.reason}
            </p>
          )}
        </td>
        <td className="py-3 pr-4 text-xs capitalize">{video.category}</td>
        <td className="py-3 pr-4">
          <span className={`text-[11px] px-2 py-1 rounded-full ${STATUS_STYLES[video.status]}`}>{video.status}</span>
        </td>
        <td className="py-3 pr-4 text-xs tabular-nums">{video.views} vues</td>
        <td className="py-3 pr-4">
          {suspended ? (
            <span className="text-[11px] px-2 py-1 rounded-full bg-red-500/15 text-red-400">Suspendue</span>
          ) : (
            <span className="text-[11px] px-2 py-1 rounded-full bg-green-500/15 text-green-400">Visible</span>
          )}
        </td>
        <td className="py-3">
          <div className="flex flex-wrap gap-1.5 items-start">
            <button
              disabled={isPending}
              onClick={() => setShowMetadata(true)}
              className="text-xs px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40"
            >
              Corriger
            </button>

            {suspended ? (
              <button
                disabled={isPending}
                onClick={() => act(false)}
                className="text-xs px-2.5 py-1.5 rounded bg-green-600 hover:bg-green-700 disabled:opacity-40"
              >
                Réactiver
              </button>
            ) : !suspendForm ? (
              <button
                disabled={isPending || video.status !== 'ready'}
                onClick={() => setSuspendForm(true)}
                className="text-xs px-2.5 py-1.5 rounded bg-red-600/80 hover:bg-red-600 disabled:opacity-40"
              >
                Suspendre
              </button>
            ) : (
              <div className="flex flex-col gap-1.5 w-52 bg-neutral-800 rounded p-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="bg-neutral-900 rounded px-2 py-1 text-xs"
                >
                  {MODERATION_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Détail (visible en audit)"
                  className="bg-neutral-900 rounded px-2 py-1 text-xs"
                />
                <div className="flex gap-1.5">
                  <button
                    disabled={!reason.trim()}
                    onClick={() => act(true, category, reason)}
                    className="text-xs px-2 py-1 rounded bg-red-600/80 hover:bg-red-600 disabled:opacity-40 flex-1"
                  >
                    Confirmer
                  </button>
                  <button
                    onClick={() => setSuspendForm(false)}
                    className="text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>
          {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
        </td>
      </tr>

      {showMetadata && <VideoMetadataModal video={video} onClose={() => setShowMetadata(false)} />}
    </>
  );
}
