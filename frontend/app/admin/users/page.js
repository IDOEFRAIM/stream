import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listUsersAdmin } from '../../../lib/api';
import UserRow from '../../../components/UserRow';

export const metadata = { title: 'Utilisateurs' };

export default async function AdminUsersPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const search = searchParams?.q || '';
  const users = await listUsersAdmin(user.token, { search });

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Utilisateurs</h1>

      <form className="mb-4">
        <input
          name="q"
          defaultValue={search}
          placeholder="Rechercher par nom ou email..."
          className="w-full max-w-sm bg-neutral-900 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
      </form>

      {users.length === 0 ? (
        <p className="text-sm text-neutral-500">Aucun utilisateur trouvé.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs text-neutral-500">
                <th className="pb-2 font-medium">Utilisateur</th>
                <th className="pb-2 font-medium">Rôle</th>
                <th className="pb-2 font-medium">Statut</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <UserRow key={u._id} user={u} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
