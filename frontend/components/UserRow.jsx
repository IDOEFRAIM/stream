'use client';

import { useState, useTransition } from 'react';
import { toggleUserBlockAction } from '../app/admin/users/actions';
import ReasonPrompt from './ReasonPrompt';

export default function UserRow({ user }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const blocked = user.status === 'blocked';

  const act = (nextBlocked, reason = '') => {
    setError('');
    startTransition(async () => {
      try {
        await toggleUserBlockAction(user._id, nextBlocked, reason);
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <tr className="border-b border-white/5">
      <td className="py-3 pr-4">
        <p className="text-sm font-medium">{user.name}</p>
        <p className="text-xs text-neutral-500">{user.email}</p>
      </td>
      <td className="py-3 pr-4 text-xs capitalize">{user.role}</td>
      <td className="py-3 pr-4">
        {blocked ? (
          <span className="text-[11px] px-2 py-1 rounded-full bg-red-500/15 text-red-400">Bloqué</span>
        ) : (
          <span className="text-[11px] px-2 py-1 rounded-full bg-green-500/15 text-green-400">Actif</span>
        )}
        {blocked && user.blockedReason && (
          <p className="text-[11px] text-neutral-500 mt-1">Motif : {user.blockedReason}</p>
        )}
      </td>
      <td className="py-3">
        {user.role !== 'admin' &&
          (blocked ? (
            <button
              disabled={isPending}
              onClick={() => act(false)}
              className="text-xs px-2.5 py-1.5 rounded bg-green-600 hover:bg-green-700 disabled:opacity-40"
            >
              Débloquer
            </button>
          ) : (
            <ReasonPrompt
              label="Bloquer"
              confirmLabel="Bloquer"
              disabled={isPending}
              onConfirm={(reason) => act(true, reason)}
            />
          ))}
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
      </td>
    </tr>
  );
}
