import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listAuditLogs } from '../../../lib/api';

export const metadata = { title: "Journal d'audit" };

const ACTIONS = [
  '',
  'campaign.approve', 'campaign.reject', 'campaign.edit', 'campaign.request_revision', 'campaign.pause', 'campaign.resume',
  'producer.approve', 'producer.reject', 'producer.set_tag', 'producer.revenue_settle',
  'advertiser.set_tag',
  'video.suspend', 'video.reactivate', 'video.edit_metadata',
  'user.block', 'user.unblock',
];

const ACTION_LABELS = {
  '': 'Toutes les actions',
  'campaign.approve': 'Campagne approuvée',
  'campaign.reject': 'Campagne refusée',
  'campaign.edit': 'Campagne modifiée',
  'campaign.request_revision': 'Révision demandée',
  'campaign.pause': 'Campagne mise en pause',
  'campaign.resume': 'Campagne reprise',
  'producer.approve': 'Producteur approuvé',
  'producer.reject': 'Producteur refusé',
  'producer.set_tag': 'Statut producteur modifié',
  'producer.revenue_settle': 'Reversement validé',
  'advertiser.set_tag': 'Statut annonceur modifié',
  'video.suspend': 'Vidéo suspendue',
  'video.reactivate': 'Vidéo réactivée',
  'video.edit_metadata': 'Métadonnées vidéo modifiées',
  'user.block': 'Compte bloqué',
  'user.unblock': 'Compte débloqué',
};

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'medium' });
}

export default async function AdminAuditPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const action = searchParams?.action || '';
  const { logs, total } = await listAuditLogs(user.token, { action, limit: 100 });

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-1">Journal d'audit</h1>
      <p className="text-sm text-neutral-500 mb-6">{total} entrée(s) — traçabilité complète des actions de modération.</p>

      {/* Formulaire GET natif (pas de JS requis) : le filtre change l'URL,
          la page se recharge côté serveur avec le nouveau paramètre. */}
      <form className="mb-4 flex gap-2">
        <select
          name="action"
          defaultValue={action}
          className="bg-neutral-900 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        >
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {ACTION_LABELS[a]}
            </option>
          ))}
        </select>
        <button type="submit" className="text-xs bg-white/10 hover:bg-white/20 px-3 py-2 rounded">
          Filtrer
        </button>
      </form>

      {logs.length === 0 ? (
        <p className="text-sm text-neutral-500">Aucune entrée pour ce filtre.</p>
      ) : (
        <div className="bg-neutral-900 rounded-lg divide-y divide-white/5">
          {logs.map((log) => (
            <div key={log._id} className="p-3 text-sm flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-medium">{ACTION_LABELS[log.action] || log.action}</span>
              <span className="text-xs text-neutral-500">par {log.actorEmail}</span>
              <span className="text-xs text-neutral-500">{formatDateTime(log.createdAt)}</span>
              <span className="text-xs text-neutral-600">IP {log.ipAddress || '—'}</span>
              {log.reason && <span className="text-xs text-neutral-400 w-full">Motif : {log.reason}</span>}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
