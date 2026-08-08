'use client';

import { useState, useTransition } from 'react';
import { reviewProducerAction } from '../app/admin/producers/actions';

const STATUS_STYLES = {
  pending: 'bg-yellow-500/15 text-yellow-400',
  approved: 'bg-green-500/15 text-green-400',
  rejected: 'bg-red-500/15 text-red-400',
};

const CONTENT_TYPE_LABELS = {
  'long-metrage': 'Long-métrage',
  serie: 'Série',
  documentaire: 'Documentaire',
  'court-metrage': 'Court-métrage',
};

export default function ProducerRow({ producer }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [share, setShare] = useState(producer.revenueSharePercent);

  const act = (status) => {
    setError('');
    startTransition(async () => {
      try {
        await reviewProducerAction(producer._id, status, status === 'approved' ? { revenueSharePercent: share } : {});
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <tr className="border-b border-white/5 align-top">
      <td className="py-3 pr-4">
        <p className="text-sm font-medium">{producer.fullName}</p>
        <p className="text-xs text-neutral-500">
          {producer.companyName || '—'} · {producer.email}
        </p>
        <p className="text-xs text-neutral-500 mt-1 max-w-xs line-clamp-2">{producer.catalogDescription}</p>
      </td>
      <td className="py-3 pr-4 text-xs">{CONTENT_TYPE_LABELS[producer.contentType]}</td>
      <td className="py-3 pr-4">
        <span className={`text-[11px] px-2 py-1 rounded-full ${STATUS_STYLES[producer.status]}`}>
          {producer.status}
        </span>
      </td>
      <td className="py-3 pr-4">
        {producer.status === 'pending' ? (
          <div className="flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={100}
              value={share}
              onChange={(e) => setShare(Number(e.target.value))}
              className="w-14 bg-neutral-800 rounded px-1.5 py-1 text-xs"
            />
            <span className="text-xs text-neutral-500">%</span>
          </div>
        ) : (
          <span className="text-xs text-neutral-400">{producer.revenueSharePercent}%</span>
        )}
      </td>
      <td className="py-3">
        {producer.status === 'pending' && (
          <div className="flex gap-2">
            <button
              disabled={isPending}
              onClick={() => act('approved')}
              className="text-xs bg-green-600 hover:bg-green-700 px-2.5 py-1.5 rounded disabled:opacity-50"
            >
              Approuver
            </button>
            <button
              disabled={isPending}
              onClick={() => act('rejected')}
              className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded disabled:opacity-50"
            >
              Refuser
            </button>
          </div>
        )}
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
      </td>
    </tr>
  );
}
