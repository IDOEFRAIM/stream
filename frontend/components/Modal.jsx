'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// Modale générique : overlay + panneau centré, fermeture au clic extérieur
// ou Échap. Rendue via un portail dans document.body — indispensable ici :
// ces modales sont déclenchées depuis des lignes de <table> (CampaignRow,
// VideoModerationRow...), et un <div> ne peut pas être enfant direct d'un
// <tbody> (HTML invalide). Pas de librairie externe pour ce besoin simple.
export default function Modal({ title, onClose, children, wide = false }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onKeyDown = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto bg-neutral-900 rounded-lg border border-white/10`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}
