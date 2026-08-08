import { notFound } from 'next/navigation';
import PrerollAdPlayer from '../../../components/PrerollAdPlayer';
import BannerAd from '../../../components/BannerAd';
import SocialActionsBar from '../../../components/SocialActionsBar';
import { getVideo, listFavorites, ApiError } from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

async function fetchVideo(id) {
  try {
    return await getVideo(id);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

// L'image de la carte de partage vient de opengraph-image.js (convention de
// fichier App Router, générée dynamiquement) : pas besoin de la répéter ici.
export async function generateMetadata({ params }) {
  const video = await fetchVideo(params.id);
  if (!video) return {};
  return {
    title: video.title,
    description: video.description?.slice(0, 150),
  };
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default async function WatchPage({ params }) {
  const video = await fetchVideo(params.id);
  if (!video) notFound();

  const user = await getCurrentUser();
  // Un seul appel pour vérifier l'état favori : acceptable au vu du volume
  // de favoris par utilisateur, évite un endpoint dédié "is-favorited".
  const favorites = user ? await listFavorites(user.token).catch(() => []) : [];
  const initialFavorited = favorites.some((v) => v._id === video.id);

  return (
    <main className="max-w-4xl mx-auto px-4 py-4">
      <PrerollAdPlayer
        videoId={video.id}
        category={video.category}
        src={video.hlsUrl}
        poster={video.thumbnailUrl}
      />

      <h1 className="text-xl font-semibold mt-4">{video.title}</h1>
      <p className="text-xs text-neutral-400 mt-1 capitalize">
        {video.category} · {video.views} vues
        {video.createdAt && <> · {formatDate(video.createdAt)}</>}
      </p>
      <p className="text-sm text-neutral-300 mt-3 whitespace-pre-line">{video.description}</p>

      <SocialActionsBar video={video} initialFavorited={initialFavorited} />

      <BannerAd placement="watch_page" category={video.category} />
    </main>
  );
}
