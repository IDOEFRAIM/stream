import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { getAdAnalytics, getBandwidth } from '../../../lib/api';
import BarChart from '../../../components/BarChart';
import HorizontalBarChart from '../../../components/HorizontalBarChart';
import StatTile from '../../../components/StatTile';

export const metadata = { title: 'Analytics' };

const COUNTRY_NAMES = {
  SN: 'Sénégal', CI: "Côte d'Ivoire", ML: 'Mali', BF: 'Burkina Faso', BJ: 'Bénin',
  TG: 'Togo', NE: 'Niger', GN: 'Guinée', NG: 'Nigeria', GH: 'Ghana', unknown: 'Inconnu',
};

function formatDay(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function formatBytes(bytes) {
  if (!bytes) return '0 Mo';
  const gb = bytes / 1024 ** 3;
  return gb >= 1 ? `${gb.toFixed(2)} Go` : `${(bytes / 1024 ** 2).toFixed(0)} Mo`;
}

export default async function AdminAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const [analytics, bandwidth] = await Promise.all([
    getAdAnalytics(user.token),
    getBandwidth(user.token),
  ]);

  const totalImpressions7d = analytics.dailyImpressions.reduce((sum, d) => sum + d.count, 0);
  const fillRate = analytics.fillRate.rate;
  const fillStatus = fillRate === null ? 'neutral' : fillRate >= 60 ? 'good' : fillRate >= 30 ? 'warning' : 'critical';

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-1">Analytics</h1>
      <p className="text-sm text-neutral-500 mb-6">Trafic publicitaire et streaming, temps réel.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <StatTile label="Impressions (7j)" value={totalImpressions7d} status="neutral" />
        <StatTile
          label="Fill Rate (24h)"
          value={fillRate === null ? '—' : `${fillRate}%`}
          sublabel={`${analytics.fillRate.filled}/${analytics.fillRate.total} demandes servies`}
          status={fillStatus}
        />
        <StatTile label="Bande passante (aujourd'hui)" value={formatBytes(bandwidth.bytesToday)} status="neutral" />
        <StatTile
          label="Pays actifs (7j)"
          value={analytics.byCountry.filter((c) => c.country !== 'unknown').length}
          status="neutral"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div className="bg-neutral-900 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-neutral-400 mb-4">Impressions par jour</h2>
          {totalImpressions7d === 0 ? (
            <p className="text-sm text-neutral-500">Pas encore de données.</p>
          ) : (
            <BarChart data={analytics.dailyImpressions} labelKey="date" valueKey="count" formatLabel={formatDay} />
          )}
        </div>

        <div className="bg-neutral-900 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-neutral-400 mb-4">Répartition par pays (7j)</h2>
          {analytics.byCountry.length === 0 ? (
            <p className="text-sm text-neutral-500">Pas encore de données.</p>
          ) : (
            <HorizontalBarChart
              data={analytics.byCountry}
              labelKey="country"
              valueKey="count"
              formatLabel={(code) => COUNTRY_NAMES[code] || code}
            />
          )}
          <p className="text-[11px] text-neutral-600 mt-3">
            Résolu depuis l'IP de connexion (précision pays). En développement local/Docker, les IP privées
            apparaissent "Inconnu" — nécessite un déploiement derrière une IP publique pour des données
            significatives.
          </p>
        </div>
      </div>
    </main>
  );
}
