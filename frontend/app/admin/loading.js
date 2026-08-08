export default function AdminLoading() {
  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <div className="h-6 bg-neutral-900 rounded animate-pulse w-48 mb-6" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-neutral-900 rounded-lg animate-pulse" />
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-3 mt-8">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-neutral-900 rounded-lg animate-pulse" />
        ))}
      </div>
    </main>
  );
}
