import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { listVideosAdmin } from '../../../lib/api';
import VideoModerationRow from '../../../components/VideoModerationRow';

export const metadata = { title: 'Modération du contenu' };

export default async function AdminContentPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') redirect('/login');

  const videos = await listVideosAdmin(user.token);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Modération du contenu</h1>

      {videos.length === 0 ? (
        <p className="text-sm text-neutral-500">Aucune vidéo pour le moment.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs text-neutral-500">
                <th className="pb-2 font-medium">Titre</th>
                <th className="pb-2 font-medium">Catégorie</th>
                <th className="pb-2 font-medium">Pipeline</th>
                <th className="pb-2 font-medium">Vues</th>
                <th className="pb-2 font-medium">Visibilité</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((video) => (
                <VideoModerationRow key={video._id} video={video} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
