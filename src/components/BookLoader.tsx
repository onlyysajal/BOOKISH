'use client';

interface BookLoaderProps {
  title?: string;
  subtitle?: string;
  progress?: number;
}

/**
 * Lightweight editorial loading placeholder shown only while a book's PDF bytes are actively fetching.
 */
export default function BookLoader({
  title = 'Loading Volume',
  subtitle = 'Fetching pages...',
  progress,
}: BookLoaderProps) {
  const stageLabel =
    typeof progress === 'number'
      ? progress < 40
        ? 'Connecting to archive...'
        : progress < 80
          ? 'Streaming pages...'
          : 'Rendering first page...'
      : subtitle;

  return (
    <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
      <div className="relative h-10 w-10">
        <span className="absolute inset-0 rounded-full border-2 border-[#d4af7a]/20" />
        <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#d4af7a] animate-spin" />
      </div>

      <h3 className="mt-5 font-serif text-lg sm:text-xl font-semibold tracking-wide text-[#f6efe2]">
        {title}
      </h3>
      <p className="mt-1 text-xs text-slate-400">{stageLabel}</p>

      {typeof progress === 'number' && (
        <div className="mt-4 w-56 sm:w-64">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b08448] via-[#d4af7a] to-[#f6e6c4] transition-all duration-300"
              style={{ width: `${Math.max(8, Math.min(100, progress))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>{subtitle}</span>
            <span className="tabular-nums text-[#d4af7a]">{Math.round(progress)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
