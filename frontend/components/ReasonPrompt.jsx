'use client';

import { useState } from 'react';

// Remplace window.prompt() pour toute action de modération qui demande un
// motif : les dialogues natifs sont incohérents entre navigateurs, bloquent
// le thread principal, et sont notoirement pénibles sur mobile Android —
// exactement le public visé. Un champ en ligne reste léger et cohérent avec
// le reste de l'UI (aucune librairie de modale nécessaire).
export default function ReasonPrompt({ label, confirmLabel = 'Confirmer', variant = 'danger', requireReason = true, disabled, onConfirm }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');

  const buttonClass =
    variant === 'danger'
      ? 'bg-red-600/80 hover:bg-red-600'
      : 'bg-green-600 hover:bg-green-700';

  if (!open) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={`text-xs px-2.5 py-1.5 rounded disabled:opacity-40 ${buttonClass}`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        autoFocus
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Motif (visible en audit)"
        className="w-40 bg-neutral-800 rounded px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-red-500"
      />
      <button
        type="button"
        disabled={requireReason && !reason.trim()}
        onClick={() => {
          onConfirm(reason);
          setOpen(false);
          setReason('');
        }}
        className={`text-xs px-2 py-1 rounded disabled:opacity-40 ${buttonClass}`}
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20"
      >
        ✕
      </button>
    </div>
  );
}
