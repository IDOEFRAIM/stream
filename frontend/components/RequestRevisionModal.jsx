'use client';

import { useState, useTransition } from 'react';
import Modal from './Modal';
import { requestRevisionAction } from '../app/admin/ads/actions';

export default function RequestRevisionModal({ campaign, onClose }) {
  const [comment, setComment] = useState('');
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      try {
        await requestRevisionAction(campaign._id, comment);
        onClose();
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <Modal title={`Demander des modifications — ${campaign.title}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {error && <p className="text-sm text-red-400">{error}</p>}
        <p className="text-xs text-neutral-400">
          Ce commentaire sera relayé à l'annonceur ({campaign.advertiserPhone || campaign.advertiserEmail}) — décrivez
          précisément ce qui doit changer.
        </p>
        <textarea
          required
          autoFocus
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Ex : le visuel dépasse le format autorisé, merci de fournir une image 16:9..."
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {isPending ? 'Envoi...' : 'Envoyer la demande de révision'}
        </button>
      </form>
    </Modal>
  );
}
