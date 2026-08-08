'use client';

import { useState, useTransition } from 'react';
import ReasonPrompt from './ReasonPrompt';
import CampaignEditModal from './CampaignEditModal';
import RequestRevisionModal from './RequestRevisionModal';
import {
  approveCampaignAction,
  rejectCampaignAction,
  pauseCampaignAction,
  resumeCampaignAction,
} from '../app/admin/ads/actions';

const STATUS_STYLES = {
  pending: 'bg-yellow-500/15 text-yellow-400',
  revision_requested: 'bg-orange-500/15 text-orange-400',
  processing: 'bg-blue-500/15 text-blue-400',
  active: 'bg-green-500/15 text-green-400',
  paused: 'bg-neutral-500/15 text-neutral-400',
  rejected: 'bg-red-500/15 text-red-400',
};

const STATUS_LABELS = {
  pending: 'En attente',
  revision_requested: 'Révision demandée',
  processing: 'Traitement...',
  active: 'Active',
  paused: 'En pause',
  rejected: 'Refusée',
};

function formatXOF(centimes) {
  return `${Math.round((centimes || 0) / 100).toLocaleString('fr-FR')} XOF`;
}

export default function CampaignRow({ campaign }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [showRevision, setShowRevision] = useState(false);

  const run = (action) => {
    setError('');
    startTransition(async () => {
      try {
        await action();
      } catch (err) {
        setError(err.message);
      }
    });
  };

  const spentPercent = campaign.budget > 0 ? Math.min(100, Math.round((campaign.spentEstimate / campaign.budget) * 100)) : null;

  return (
    <>
      <tr className="border-b border-white/5 align-top">
        <td className="py-3 pr-4">
          <p className="text-sm font-medium">{campaign.title}</p>
          <p className="text-xs text-neutral-500">
            {campaign.advertiserName} · {campaign.advertiserEmail}
          </p>
          {campaign.status === 'revision_requested' && campaign.adminComment && (
            <p className="text-xs text-orange-400 mt-1">Commentaire : {campaign.adminComment}</p>
          )}
          {campaign.status === 'rejected' && campaign.rejectionReason && (
            <p className="text-xs text-red-400 mt-1">Motif : {campaign.rejectionReason}</p>
          )}
          {campaign.status === 'paused' && (
            <p className="text-xs text-neutral-500 mt-1">
              Pause : {campaign.pausedReason === 'budget_exhausted' ? 'budget épuisé' : campaign.pausedReason === 'impression_cap' ? 'plafond atteint' : 'manuelle'}
            </p>
          )}
        </td>
        <td className="py-3 pr-4 text-xs capitalize">
          {campaign.type} · {campaign.targetRegion || 'toutes régions'}
        </td>
        <td className="py-3 pr-4 text-xs tabular-nums">
          {campaign.impressions} vues · {campaign.clicks} clics
          {campaign.budget > 0 && (
            <div className="w-20 h-1.5 bg-neutral-800 rounded overflow-hidden mt-1">
              <div className="h-full bg-red-600" style={{ width: `${spentPercent}%` }} />
            </div>
          )}
          {campaign.budget > 0 && (
            <p className="text-[10px] text-neutral-500 mt-0.5">
              {formatXOF(campaign.spentEstimate)} / {formatXOF(campaign.budget)}
            </p>
          )}
        </td>
        <td className="py-3 pr-4">
          <span className={`text-[11px] px-2 py-1 rounded-full ${STATUS_STYLES[campaign.status]}`}>
            {STATUS_LABELS[campaign.status]}
          </span>
        </td>
        <td className="py-3">
          <div className="flex flex-wrap gap-1.5 max-w-[220px]">
            {(campaign.status === 'pending' || campaign.status === 'revision_requested') && (
              <>
                <button
                  disabled={isPending}
                  onClick={() => run(() => approveCampaignAction(campaign._id))}
                  className="text-xs bg-green-600 hover:bg-green-700 px-2.5 py-1.5 rounded disabled:opacity-50"
                >
                  Approuver
                </button>
                {campaign.status === 'pending' && (
                  <button
                    disabled={isPending}
                    onClick={() => setShowRevision(true)}
                    className="text-xs bg-orange-600/80 hover:bg-orange-600 px-2.5 py-1.5 rounded disabled:opacity-50"
                  >
                    Demander modif.
                  </button>
                )}
                <ReasonPrompt label="Refuser" confirmLabel="Refuser" disabled={isPending} onConfirm={(reason) => run(() => rejectCampaignAction(campaign._id, reason))} />
              </>
            )}

            {campaign.status === 'active' && (
              <>
                <button
                  disabled={isPending}
                  onClick={() => setShowEdit(true)}
                  className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded disabled:opacity-50"
                >
                  Modifier
                </button>
                <ReasonPrompt label="Pause" confirmLabel="Mettre en pause" requireReason={false} disabled={isPending} onConfirm={(reason) => run(() => pauseCampaignAction(campaign._id, reason))} />
              </>
            )}

            {campaign.status === 'paused' && (
              <>
                <button
                  disabled={isPending}
                  onClick={() => run(() => resumeCampaignAction(campaign._id))}
                  className="text-xs bg-green-600 hover:bg-green-700 px-2.5 py-1.5 rounded disabled:opacity-50"
                >
                  Reprendre
                </button>
                <button
                  disabled={isPending}
                  onClick={() => setShowEdit(true)}
                  className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded disabled:opacity-50"
                >
                  Modifier
                </button>
              </>
            )}
          </div>
          {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
        </td>
      </tr>

      {showEdit && <CampaignEditModal campaign={campaign} onClose={() => setShowEdit(false)} />}
      {showRevision && <RequestRevisionModal campaign={campaign} onClose={() => setShowRevision(false)} />}
    </>
  );
}
