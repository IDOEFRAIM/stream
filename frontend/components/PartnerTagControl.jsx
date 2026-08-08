'use client';

import { useState, useTransition } from 'react';

const TAG_STYLES = {
  none: 'bg-neutral-500/15 text-neutral-400',
  verified: 'bg-blue-500/15 text-blue-400',
  premium: 'bg-amber-500/15 text-amber-400',
  suspended: 'bg-red-500/15 text-red-400',
};

const TAG_LABELS = {
  none: 'Standard',
  verified: 'Vérifié',
  premium: 'Partenaire Premium',
  suspended: 'Suspendu',
};

// Réutilisé pour les producteurs ET les annonceurs — même vocabulaire de
// confiance des deux côtés de la marketplace (voir Producer.tag / Advertiser.tag).
// Pas de window.prompt() : un champ inline apparaît pour le motif quand la
// suspension est choisie (même pattern que ReasonPrompt.jsx).
export default function PartnerTagControl({ currentTag, onSetTag }) {
  const [open, setOpen] = useState(false);
  const [pendingSuspend, setPendingSuspend] = useState(false);
  const [reason, setReason] = useState('');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const apply = (tag) => {
    setError('');
    if (tag === 'suspended') {
      setPendingSuspend(true);
      return;
    }
    setOpen(false);
    startTransition(async () => {
      try {
        await onSetTag(tag, '');
      } catch (err) {
        setError(err.message);
      }
    });
  };

  const confirmSuspend = () => {
    setOpen(false);
    setPendingSuspend(false);
    startTransition(async () => {
      try {
        await onSetTag('suspended', reason);
        setReason('');
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        disabled={isPending}
        onClick={() => setOpen((o) => !o)}
        className={`text-[11px] px-2 py-1 rounded-full disabled:opacity-50 ${TAG_STYLES[currentTag]}`}
      >
        {TAG_LABELS[currentTag]} ▾
      </button>
      {open && !pendingSuspend && (
        <ul className="absolute z-10 top-full mt-1 left-0 bg-neutral-800 border border-white/10 rounded shadow-lg overflow-hidden min-w-[160px] text-xs">
          {Object.keys(TAG_LABELS).map((tag) => (
            <li key={tag}>
              <button
                onClick={() => apply(tag)}
                className={`w-full text-left px-3 py-2 hover:bg-white/10 ${tag === currentTag ? 'text-red-500' : ''}`}
              >
                {TAG_LABELS[tag]}
              </button>
            </li>
          ))}
        </ul>
      )}
      {pendingSuspend && (
        <div className="absolute z-10 top-full mt-1 left-0 bg-neutral-800 border border-white/10 rounded shadow-lg p-2 w-56">
          <input
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Motif de suspension (audit)"
            className="w-full bg-neutral-900 rounded px-2 py-1 text-xs mb-1.5"
          />
          <div className="flex gap-1.5">
            <button
              disabled={!reason.trim()}
              onClick={confirmSuspend}
              className="text-xs px-2 py-1 rounded bg-red-600/80 hover:bg-red-600 disabled:opacity-40 flex-1"
            >
              Suspendre
            </button>
            <button
              onClick={() => {
                setPendingSuspend(false);
                setOpen(false);
              }}
              className="text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
    </div>
  );
}
