import { SkeletonPlayer } from '../../../components/Skeletons';

export default function WatchLoading() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-4">
      <SkeletonPlayer />
      <div className="mt-4 space-y-2">
        <div className="h-5 bg-neutral-900 rounded animate-pulse w-2/3" />
        <div className="h-3 bg-neutral-900 rounded animate-pulse w-1/3" />
        <div className="h-3 bg-neutral-900 rounded animate-pulse w-full mt-3" />
        <div className="h-3 bg-neutral-900 rounded animate-pulse w-5/6" />
      </div>
    </main>
  );
}
