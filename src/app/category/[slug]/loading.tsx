export default function CategoryLoading() {
  return (
    <div className="min-h-screen bg-[#07080d] text-[#f5efe6] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded-full bg-white/[0.05]" />
        <div className="h-32 w-full rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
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
