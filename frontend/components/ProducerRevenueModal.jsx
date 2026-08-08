'use client';

import { useEffect, useState, useTransition } from 'react';
import Modal from './Modal';
import { settleProducerRevenueAction } from '../app/admin/partners/actions';

function formatXOF(centimes) {
  return `${Math.round((centimes || 0) / 100).toLocaleString('fr-FR')} XOF`;
}

export default function ProducerRevenueModal({ producer, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch(`/api/admin/producers/${producer._id}/revenue`)
      .then((res) => res.json())
      .then(setData)
      .catch(() => setError('Impossible de charger le rapport'));
  }, [producer._id]);

  const settle = () => {
    startTransition(async () => {
      try {
        await settleProducerRevenueAction(producer._id);
        setData((prev) => ({ ...prev, paidTotal: prev.paidTotal + prev.accruedTotal, accruedTotal: 0 }));
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <Modal title={`Reversement — ${producer.fullName}`} onClose={onClose} wide>
      {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
      {!data ? (
        <p className="text-sm text-neutral-500">Chargement...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-neutral-800 rounded p-3">
              <p className="text-xs text-neutral-400">À verser</p>
              <p className="text-lg font-semibold text-amber-400">{formatXOF(data.accruedTotal)}</p>
              <p className="text-[11px] text-neutral-500">{data.accruedCount} évènement(s)</p>
            </div>
            <div className="bg-neutral-800 rounded p-3">
              <p className="text-xs text-neutral-400">Déjà versé</p>
              <p className="text-lg font-semibold text-green-400">{formatXOF(data.paidTotal)}</p>
              <p className="text-[11px] text-neutral-500">{data.paidCount} évènement(s)</p>
            </div>
          </div>

          <button
            disabled={data.accruedTotal === 0 || isPending}
            onClick={settle}
            className="w-full bg-green-600 hover:bg-green-700 rounded py-2.5 text-sm font-semibold disabled:opacity-40 mb-4"
          >
            {isPending ? 'Validation...' : 'Valider le versement (paiement effectué)'}
          </button>

          <p className="text-xs text-neutral-400 mb-2">Historique récent</p>
          <div className="max-h-64 overflow-y-auto space-y-1.5">
            {data.entries.map((entry) => (
              <div key={entry._id} className="flex justify-between text-xs bg-neutral-800/50 rounded px-2 py-1.5">
                <span className="text-neutral-300">{entry.video?.title || 'Vidéo supprimée'}</span>
                <span className="tabular-nums">{formatXOF(entry.amount)}</span>
                <span className={entry.status === 'paid' ? 'text-green-400' : 'text-amber-400'}>{entry.status}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
