import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../lib/session';
import { listFavorites } from '../../lib/api';
import VideoCard from '../../components/VideoCard';

export const metadata = { title: 'Ma Liste' };

export default async function MyListPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const videos = await listFavorites(user.token).catch(() => []);

  return (
    <main className="px-4 sm:px-8 py-6">
      <h1 className="text-xl font-bold mb-4">Ma Liste</h1>

      {videos.length === 0 ? (
        <p className="text-sm text-neutral-500">
          Rien pour l'instant — ajoutez des vidéos à Ma Liste depuis leur page de lecture.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}
    </main>
  );
}
