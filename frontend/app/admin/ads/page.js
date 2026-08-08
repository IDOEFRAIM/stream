import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listCampaigns } from '../../../lib/api';
import CampaignRow from '../../../components/CampaignRow';

export const metadata = { title: 'Régie publicitaire' };

export default async function AdminAdsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    redirect('/login');
  }

  const campaigns = await listCampaigns(user.token);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Campagnes publicitaires</h1>

      {campaigns.length === 0 ? (
        <p className="text-sm text-neutral-500">Aucune campagne soumise pour le moment.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs text-neutral-500">
                <th className="pb-2 font-medium">Campagne</th>
                <th className="pb-2 font-medium">Format / Ciblage</th>
                <th className="pb-2 font-medium">Stats</th>
                <th className="pb-2 font-medium">Statut</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <CampaignRow key={campaign._id} campaign={campaign} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
