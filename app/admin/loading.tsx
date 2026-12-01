export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="h-12 w-72 animate-pulse rounded-xl bg-black/10" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded-2xl border border-black/20 bg-white"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-black/20 bg-white" />
    </div>
  );
}
