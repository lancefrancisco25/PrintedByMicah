export default function RootLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-10 w-64 animate-pulse rounded-full border border-black/20 bg-white" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-64 animate-pulse rounded-2xl border border-black/20 bg-white" />
        <div className="h-64 animate-pulse rounded-2xl border border-black/20 bg-[#ADD0E4]/35" />
      </div>
    </div>
  );
}
