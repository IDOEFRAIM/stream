import Link from 'next/link';
import Image from 'next/image';

// Volontairement une image fixe, pas une vidéo en autoplay en arrière-plan :
// un hero vidéo consommerait de la data en continu avant même que
// l'utilisateur ait choisi de regarder quoi que ce soit.
export default function HeroBanner({ video }) {
  if (!video) return null;

  return (
    <section className="relative w-full aspect-[16/10] sm:aspect-[21/9] max-h-[70vh] overflow-hidden">
      {video.thumbnailUrl && (
        <Image
          src={video.thumbnailUrl}
          alt={video.title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/80 sm:from-neutral-950/70 to-transparent" />

      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8 max-w-xl">
        <span className="text-xs font-semibold text-red-500 uppercase tracking-wide">
          En vedette
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold mt-1 leading-tight">{video.title}</h1>
        <p className="text-sm text-neutral-300 mt-2 line-clamp-2">{video.description}</p>

        <div className="flex gap-3 mt-4">
          <Link
            href={`/watch/${video._id}`}
            className="flex items-center gap-2 bg-white text-black font-semibold text-sm px-5 py-2 rounded hover:bg-neutral-200 transition"
          >
            ▶ Regarder
          </Link>
        </div>
      </div>
    </section>
  );
}
