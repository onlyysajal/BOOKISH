'use client';

interface BookLoaderProps {
  title?: string;
  subtitle?: string;
  progress?: number;
}

export default function BookLoader({
  title = 'Opening Your Volume',
  subtitle = 'Preparing pages from the archive...',
  progress,
}: BookLoaderProps) {
  const stageLabel =
    typeof progress === 'number'
      ? progress < 35
        ? 'Connecting to archive...'
        : progress < 75
          ? 'Streaming book pages...'
          : 'Rendering crisp canvas...'
      : subtitle;

  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      {/* Enhanced 3D Hardcover Book Turning Pages Loader */}
      <div className="relative flex items-center justify-center">
        {/* Warm golden aura glow */}
        <div
          aria-hidden="true"
          className="absolute h-28 w-36 rounded-full bg-amber-400/20 blur-2xl animate-pulse"
        />

        <div className="bookish-enhanced-book" aria-hidden="true">
          <div className="bookish-enhanced-cover-left" />
          <div className="bookish-enhanced-cover-right" />
          <div className="bookish-enhanced-spine" />
          <div className="bookish-enhanced-leaf leaf-1" />
          <div className="bookish-enhanced-leaf leaf-2" />
          <div className="bookish-enhanced-leaf leaf-3" />
          <div className="bookish-enhanced-leaf leaf-4" />
          <div className="bookish-enhanced-ribbon" />
        </div>
      </div>

      <h3 className="mt-7 font-serif text-xl sm:text-2xl font-bold tracking-wide text-amber-50">
        {title}
      </h3>
      <p className="mt-1.5 text-xs sm:text-sm text-amber-200/80">
        {stageLabel}
      </p>

      {typeof progress === 'number' && (
        <div className="mt-5 w-60 sm:w-72">
          <div className="h-2 w-full overflow-hidden rounded-full border border-amber-300/20 bg-black/60 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-300 to-amber-500 transition-all duration-300 shadow-[0_0_12px_rgba(251,191,36,0.6)]"
              style={{ width: `${Math.max(8, Math.min(100, progress))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-medium tracking-wider text-amber-300/80">
            <span>{subtitle}</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
