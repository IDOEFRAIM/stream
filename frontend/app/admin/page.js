import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser } from '../../lib/session';
import { listAuditLogs } from '../../lib/api';
import SystemHealthPanel from '../../components/SystemHealthPanel';

export const metadata = { title: 'Command Center' };

const SECTIONS = [
  { href: '/admin/content', label: 'Contenu', desc: 'Modérer & corriger les vidéos' },
  { href: '/admin/users', label: 'Utilisateurs', desc: 'Comptes, blocage' },
  { href: '/admin/ads', label: 'Campagnes pub', desc: 'Négociation, budget, pause' },
  { href: '/admin/partners', label: 'Partenaires', desc: 'Annuaire, reversements' },
  { href: '/admin/analytics', label: 'Analytics', desc: 'Trafic, fill rate, bande passante' },
  { href: '/admin/producers', label: 'Candidatures Hub', desc: 'Nouveaux producteurs' },
  { href: '/admin/upload', label: 'Ajouter une vidéo', desc: 'Upload + transcodage' },
  { href: '/admin/teasers', label: 'Reels', desc: 'Publier un teaser' },
  { href: '/admin/audit', label: 'Journal d’audit', desc: 'Historique complet' },
];

const ACTION_LABELS = {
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
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

export default async function AdminCommandCenterPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const recentActivity = await listAuditLogs(user.token, { limit: 6 }).catch(() => ({ logs: [] }));

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-1">Command Center</h1>
      <p className="text-sm text-neutral-500 mb-6">Supervision et contrôle en un seul endroit.</p>

      <h2 className="text-sm font-semibold text-neutral-400 mb-3">Santé du système</h2>
      <SystemHealthPanel />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
        <div className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Sections</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {SECTIONS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="bg-neutral-900 hover:bg-neutral-800 rounded-lg p-4 transition-colors"
              >
                <p className="font-semibold text-sm">{s.label}</p>
                <p className="text-xs text-neutral-500 mt-1">{s.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-neutral-400 mb-3">Activité récente</h2>
          <div className="bg-neutral-900 rounded-lg divide-y divide-white/5">
            {recentActivity.logs.length === 0 && (
              <p className="text-sm text-neutral-500 p-4">Aucune action enregistrée.</p>
            )}
            {recentActivity.logs.map((log) => (
              <div key={log._id} className="p-3 text-xs">
                <p className="font-medium">{ACTION_LABELS[log.action] || log.action}</p>
                <p className="text-neutral-500 mt-0.5">
                  {log.actorEmail} · {formatDateTime(log.createdAt)}
                </p>
              </div>
            ))}
          </div>
          <Link href="/admin/audit" className="text-xs text-red-500 hover:text-red-400 mt-2 inline-block">
            Voir tout le journal →
          </Link>
        </div>
      </div>
    </main>
  );
}
