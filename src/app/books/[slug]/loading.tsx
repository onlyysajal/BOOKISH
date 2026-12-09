export default function BookRouteLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-[#07080d] text-[#f5efe6]">
      <div className="h-14 border-b border-white/[0.06] bg-[#0b0e17]/80 px-4 sm:px-6 flex items-center justify-between animate-pulse">
        <div className="h-6 w-40 rounded-full bg-white/[0.06]" />
        <div className="h-7 w-28 rounded-full bg-white/[0.06]" />
      </div>
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="aspect-[3/4] w-full max-w-md rounded-2xl border border-white/[0.07] bg-white/[0.03] animate-pulse flex flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-[#d4af7a]/40 border-t-[#d4af7a] animate-spin" />
          <p className="font-serif text-sm tracking-wide text-[#e8cb9b]/80">
            Loading volume...
          </p>
        </div>
      </div>
    </div>
  );
}
