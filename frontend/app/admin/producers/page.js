import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listProducers } from '../../../lib/api';
import ProducerRow from '../../../components/ProducerRow';

export const metadata = { title: 'Hub Producteurs — Candidatures' };

export default async function AdminProducersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    redirect('/login');
  }

  const producers = await listProducers(user.token);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Candidatures producteurs</h1>

      {producers.length === 0 ? (
        <p className="text-sm text-neutral-500">Aucune candidature soumise pour le moment.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs text-neutral-500">
                <th className="pb-2 font-medium">Producteur</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium">Statut</th>
                <th className="pb-2 font-medium">Part revenus</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {producers.map((producer) => (
                <ProducerRow key={producer._id} producer={producer} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
