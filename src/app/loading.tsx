export default function LibraryLoading() {
  return (
    <div className="min-h-screen bg-[#07080d] text-[#f5efe6] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8 animate-pulse">
        <div className="h-12 w-full rounded-2xl bg-white/[0.04]" />
        <div className="h-64 w-full rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-2xl border border-white/[0.06] bg-white/[0.03]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
