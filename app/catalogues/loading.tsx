export default function CataloguesLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="space-y-3 border-b border-black pb-6">
        <div className="h-4 w-40 animate-pulse rounded-full bg-black/10" />
        <div className="h-9 w-80 max-w-full animate-pulse rounded-xl bg-black/10" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-72 animate-pulse rounded-2xl border border-black/20 bg-white"
          />
        ))}
      </div>
    </div>
  );
}
