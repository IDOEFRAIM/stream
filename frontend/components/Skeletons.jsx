// Pièces réutilisables par les fichiers loading.js (convention App Router :
// affichées automatiquement pendant le rendu serveur de la page réelle, via
// React Suspense — zéro configuration côté page, zéro écran blanc).
// Server Components purs, aucune interactivité, poids quasi nul.

export function SkeletonCard() {
  return (
    <div className="shrink-0 w-[42vw] sm:w-48 md:w-56 rounded-lg overflow-hidden bg-neutral-900">
      <div className="aspect-video bg-neutral-800 animate-pulse" />
      <div className="p-2 space-y-1.5">
        <div className="h-3 bg-neutral-800 rounded animate-pulse w-4/5" />
        <div className="h-2.5 bg-neutral-800 rounded animate-pulse w-1/3" />
      </div>
    </div>
  );
}

export function SkeletonRow({ count = 6 }) {
  return (
    <div className="flex gap-3 overflow-x-hidden px-4 sm:px-8 pb-1">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonHero() {
  return <div className="w-full aspect-[16/10] sm:aspect-[21/9] max-h-[70vh] bg-neutral-900 animate-pulse" />;
}

export function SkeletonPlayer() {
  return <div className="w-full aspect-video bg-neutral-900 rounded-lg animate-pulse" />;
}
