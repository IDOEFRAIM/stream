import { redirect } from 'next/navigation';
import { getCurrentUser } from '../../../lib/session';
import { getVideos } from '../../../lib/api';
import TeaserUploadForm from '../../../components/TeaserUploadForm';

export const metadata = { title: 'Publier un Teaser' };

export default async function AdminTeasersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    redirect('/login');
  }

  const { videos } = await getVideos({ limit: 100 }).catch(() => ({ videos: [] }));

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-xl font-bold mb-6">Publier un teaser (Reels)</h1>
      <TeaserUploadForm videos={videos} />
    </main>
  );
}
