import { SkeletonHero, SkeletonRow } from '../components/Skeletons';

// Affiché automatiquement par Next.js pendant le rendu serveur de page.js
// (fetch du catalogue + teasers) — le squelette reproduit la mise en page
// finale pour qu'il n'y ait aucun saut visuel à l'arrivée du contenu réel.
export default function HomeLoading() {
  return (
    <main>
      <SkeletonHero />
      <div className="mt-6 space-y-6 pb-10">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    </main>
  );
}
