import { Fragment } from 'react';
import HeroBanner from '../components/HeroBanner';
import CategoryRow from '../components/CategoryRow';
import BannerAd from '../components/BannerAd';
import ReelsSwipe from '../components/ReelsSwipe';
import { getVideos, getTeasers } from '../lib/api';

const CATEGORY_LABELS = {
  film: 'Films',
  serie: 'Séries',
  musique: 'Musique',
  education: 'Documentaires & Éducation',
  sport: 'Sport',
  actualite: 'Actualités',
  autre: 'À découvrir',
};

// Server Component : le HTML du catalogue arrive déjà rempli, revalidé
// toutes les 60s via `next.revalidate` (lib/api.js) — pas d'attente d'un
// appel API côté client pour le premier affichage.
export default async function HomePage() {
  // Dégrade proprement (catalogue vide) plutôt qu'une page d'erreur si
  // l'API est momentanément injoignable — l'accueil doit rester consultable.
  const [{ videos }, teasers] = await Promise.all([
    getVideos({ limit: 48 }).catch(() => ({ videos: [] })),
    getTeasers(15).catch(() => []),
  ]);

  const featured = [...videos].sort((a, b) => b.views - a.views)[0];

  const byCategory = videos.reduce((acc, video) => {
    (acc[video.category] ??= []).push(video);
    return acc;
  }, {});

  return (
    <main>
      <HeroBanner video={featured} />

      <ReelsSwipe teasers={teasers} />

      <div className="pb-10">
        {Object.entries(byCategory).map(([category, list], i) => (
          <Fragment key={category}>
            <CategoryRow title={CATEGORY_LABELS[category] || category} videos={list} priority={i === 0} />
            {/* Une bannière toutes les 2 lignes : présence commerciale sans saturer le feed */}
            {i % 2 === 1 && <BannerAd placement="home_feed" />}
          </Fragment>
        ))}

        {videos.length === 0 && (
          <p className="text-center text-neutral-500 mt-16 text-sm">
            Aucune vidéo disponible pour le moment.
          </p>
        )}
      </div>
    </main>
  );
}
