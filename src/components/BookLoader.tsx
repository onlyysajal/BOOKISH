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
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {/* Classic 3D flipping-pages book loader */}
      <div className="bookish-loader-book" aria-hidden="true">
        <div className="bookish-loader-page" />
        <div className="bookish-loader-page" />
        <div className="bookish-loader-page" />
      </div>

      <h3 className="mt-6 font-serif text-xl sm:text-2xl font-semibold tracking-wide text-amber-50">
        {title}
      </h3>
      <p className="mt-1.5 text-xs sm:text-sm text-amber-200/70">{subtitle}</p>

      {typeof progress === 'number' && (
        <div className="mt-5 w-56 sm:w-64">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-950/70 border border-amber-200/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-amber-400 transition-all duration-300"
              style={{ width: `${Math.max(6, Math.min(100, progress))}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] font-medium tracking-wider text-amber-300/75">
            {Math.round(progress)}% LOADED
          </p>
        </div>
      )}
    </div>
  );
}
