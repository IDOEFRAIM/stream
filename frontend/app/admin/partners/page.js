import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listProducers, listAdvertisers } from '../../../lib/api';
import ProducerPartnerRow from '../../../components/ProducerPartnerRow';
import AdvertiserPartnerRow from '../../../components/AdvertiserPartnerRow';

export const metadata = { title: 'Annuaire des partenaires' };

export default async function AdminPartnersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const [allProducers, advertisers] = await Promise.all([
    listProducers(user.token),
    listAdvertisers(user.token),
  ]);
  const producers = allProducers.filter((p) => p.status === 'approved');

  return (
    <main className="max-w-6xl mx-auto px-4 py-8 space-y-10">
      <div>
        <h1 className="text-xl font-bold mb-1">Annuaire des partenaires</h1>
        <p className="text-sm text-neutral-500">
          Producteurs et annonceurs actifs — statut de confiance et volumes générés.
        </p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-neutral-400 mb-3">Producteurs ({producers.length})</h2>
        {producers.length === 0 ? (
          <p className="text-sm text-neutral-500">Aucun producteur approuvé pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs text-neutral-500">
                  <th className="pb-2 font-medium">Producteur</th>
                  <th className="pb-2 font-medium">Trafic</th>
                  <th className="pb-2 font-medium">Part revenus</th>
                  <th className="pb-2 font-medium">Statut</th>
                  <th className="pb-2 font-medium">Reversement</th>
                </tr>
              </thead>
              <tbody>
                {producers.map((p) => (
                  <ProducerPartnerRow key={p._id} producer={p} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-neutral-400 mb-3">Annonceurs ({advertisers.length})</h2>
        {advertisers.length === 0 ? (
          <p className="text-sm text-neutral-500">Aucun annonceur pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs text-neutral-500">
                  <th className="pb-2 font-medium">Annonceur</th>
                  <th className="pb-2 font-medium">Campagnes</th>
                  <th className="pb-2 font-medium">Trafic généré</th>
                  <th className="pb-2 font-medium">Budget cumulé</th>
                  <th className="pb-2 font-medium">Statut</th>
                </tr>
              </thead>
              <tbody>
                {advertisers.map((a) => (
                  <AdvertiserPartnerRow key={a.email} advertiser={a} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
