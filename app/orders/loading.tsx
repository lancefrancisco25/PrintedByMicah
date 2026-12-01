export default function OrdersLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-black/10" />
      {Array.from({ length: 2 }).map((_, idx) => (
        <div
          key={idx}
          className="h-56 animate-pulse rounded-2xl border border-black/20 bg-white"
        />
      ))}
    </div>
  );
}
