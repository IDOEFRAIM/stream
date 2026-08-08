import Link from 'next/link';
import Image from 'next/image';

function formatDuration(seconds = 0) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Composant serveur pur (pas d'état, pas d'event handler complexe) :
// zéro JS supplémentaire envoyé au client pour chaque carte de la grille.
export default function VideoCard({ video, priority = false }) {
  return (
    <Link
      href={`/watch/${video._id}`}
      className="group shrink-0 w-[42vw] sm:w-48 md:w-56 rounded-lg overflow-hidden bg-neutral-900 hover:ring-2 hover:ring-red-500/60 transition"
    >
      <div className="relative aspect-video bg-neutral-800">
        {video.thumbnailUrl ? (
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            loading={priority ? 'eager' : 'lazy'}
            sizes="(max-width: 640px) 42vw, 224px"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-600 text-xs">
            Pas de vignette
          </div>
        )}
        <span className="absolute bottom-1 right-1 bg-black/85 text-[11px] px-1.5 py-0.5 rounded font-medium">
          {formatDuration(video.durationSeconds)}
        </span>
      </div>
      <div className="p-2">
        <h3 className="text-sm font-medium line-clamp-2 text-neutral-100">{video.title}</h3>
        <p className="text-xs text-neutral-400 mt-0.5 capitalize">{video.category}</p>
      </div>
    </Link>
  );
}
