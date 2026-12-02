export default function MangaSectionLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#05020b] px-4 text-center text-indigo-50">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-indigo-400/50 border-t-blue-300 animate-spin" />
        <div className="h-12 w-12 rounded-full border-2 border-purple-500/40 border-b-red-400 animate-spin [animation-direction:reverse]" />
      </div>
      <p className="mt-5 font-serif text-lg font-bold tracking-[0.22em] text-indigo-100 uppercase">
        Unsealing Anime Archive
      </p>
      <p className="mt-1 text-xs tracking-wider text-indigo-300/75">
        Summoning Jujutsu Kaisen Manga Domain...
      </p>
    </div>
  );
}
