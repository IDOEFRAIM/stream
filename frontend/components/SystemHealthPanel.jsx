'use client';

import { useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 15000;

function formatBytes(bytes) {
  if (bytes == null) return '—';
  const gb = bytes / 1024 ** 3;
  return gb >= 1 ? `${gb.toFixed(1)} Go` : `${(bytes / 1024 ** 2).toFixed(0)} Mo`;
}

function StatusDot({ ok }) {
  return <span className={`h-2 w-2 rounded-full ${ok ? 'bg-green-500' : 'bg-red-500'}`} />;
}

// Interroge /api/admin/health toutes les 15s — assez réactif pour un outil
// de diagnostic sans matraquer le backend (pas de websocket nécessaire pour
// ce niveau de fraîcheur). Dégrade proprement si le backend est injoignable.
export default function SystemHealthPanel() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchHealth = () => {
      fetch('/api/admin/health', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => !cancelled && (setHealth(data), setError(false)))
        .catch(() => !cancelled && setError(true));
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-sm text-red-400">
        Backend injoignable — supervision indisponible.
      </div>
    );
  }

  if (!health) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-neutral-900 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  const queueBacklog = health.queue.waiting + health.queue.active;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-neutral-900 rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <StatusDot ok={health.mongo.connected} /> MongoDB
        </div>
        <p className="text-lg font-semibold mt-1 capitalize">{health.mongo.state}</p>
      </div>

      <div className="bg-neutral-900 rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <StatusDot ok={health.redis.connected} /> Redis
        </div>
        <p className="text-lg font-semibold mt-1">
          {health.redis.connected ? `${health.redis.latencyMs}ms` : 'Injoignable'}
        </p>
      </div>

      <div className="bg-neutral-900 rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <StatusDot ok={queueBacklog < 10} /> File de transcodage
        </div>
        <p className="text-lg font-semibold mt-1">
          {health.queue.active} actif{health.queue.active > 1 ? 's' : ''} · {health.queue.waiting} en attente
        </p>
        {health.queue.failed > 0 && (
          <p className="text-xs text-red-400 mt-0.5">{health.queue.failed} échec(s)</p>
        )}
      </div>

      <div className="bg-neutral-900 rounded-lg p-4">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <StatusDot ok={!health.disk || health.disk.usedPercent < 85} /> Disque de stockage
        </div>
        {health.disk ? (
          <p className="text-lg font-semibold mt-1">
            {health.disk.usedPercent}% · {formatBytes(health.disk.freeBytes)} libre
          </p>
        ) : (
          <p className="text-sm text-neutral-500 mt-1">Non disponible sur cet OS</p>
        )}
      </div>
    </div>
  );
}
