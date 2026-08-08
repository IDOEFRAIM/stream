import VideoCard from './VideoCard';

// Carrousel horizontal en scroll natif (pas de librairie JS de slider) :
// léger, fonctionne au doigt sans dépendance, dégrade parfaitement en grille
// scrollable sur les petits écrans.
export default function CategoryRow({ title, videos, priority = false }) {
  if (!videos?.length) return null;

  return (
    <section className="mt-6">
      <h2 className="text-base sm:text-lg font-semibold px-4 sm:px-8 mb-2">{title}</h2>
      <div className="flex gap-3 overflow-x-auto scroll-row px-4 sm:px-8 pb-1">
        {videos.map((video) => (
          <VideoCard key={video._id} video={video} priority={priority} />
        ))}
      </div>
    </section>
  );
}
