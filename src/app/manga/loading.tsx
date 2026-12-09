export default function MangaSectionLoading() {
  return (
    <div className="min-h-screen bg-[#05020b] text-indigo-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
        <div className="h-12 w-full rounded-2xl bg-indigo-950/40" />
        <div className="h-56 w-full rounded-3xl border border-indigo-500/20 bg-indigo-950/25" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] rounded-2xl border border-indigo-500/20 bg-indigo-950/25"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
