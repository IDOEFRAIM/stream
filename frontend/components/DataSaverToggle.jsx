'use client';

import { useDataSaver } from '../providers/DataSaverProvider';

export default function DataSaverToggle() {
  const { enabled, toggle, hydrated, autoDetected } = useDataSaver();

  // Rien avant hydratation : évite un flash "désactivé -> activé" au chargement
  if (!hydrated) return <div className="w-[132px] h-7" aria-hidden />;

  return (
    <button
      type="button"
      onClick={toggle}
      title={
        autoDetected
          ? 'Activé automatiquement : réseau lent détecté. Cliquez pour ajuster manuellement.'
          : 'Limite la qualité vidéo à 360p pour économiser votre forfait data'
      }
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
        enabled
          ? 'bg-red-600 border-red-600 text-white'
          : 'bg-transparent border-white/20 text-neutral-300 hover:border-white/40'
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${enabled ? 'bg-white animate-pulse' : 'bg-neutral-500'}`} />
      <span className="hidden sm:inline">
        Économie de données{autoDetected ? ' (auto)' : ''}
      </span>
      <span className="sm:hidden">Éco. data{autoDetected ? ' ⚡' : ''}</span>
    </button>
  );
}
