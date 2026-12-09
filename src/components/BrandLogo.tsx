'use client';

import { APP_VERSION } from '@/lib/app-version';

interface BrandLogoProps {
  variant?: 'default' | 'manga' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  subtitle?: string;
}

export function BrandEmblem({
  variant = 'default',
  size = 'md',
}: Pick<BrandLogoProps, 'variant' | 'size'>) {
  const dim =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9 sm:h-10 sm:w-10';

  const borderClass =
    variant === 'manga'
      ? 'border-rose-500/60 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
      : variant === 'light'
        ? 'border-stone-900/20 shadow-md'
        : 'border-[#d4af7a]/45 shadow-[0_0_16px_rgba(220,38,38,0.22)]';

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={`/logo.jpg?v=${APP_VERSION}`}
      alt="BHIKMANGA Logo"
      className={`${dim} shrink-0 rounded-xl border bg-black object-cover transition-transform duration-300 group-hover:scale-[1.05] ${borderClass}`}
    />
  );
}

export default function BrandLogo({
  variant = 'default',
  size = 'md',
  showWordmark = true,
  subtitle,
}: BrandLogoProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
      <BrandEmblem variant={variant} size={size} />
      {showWordmark && (
        <div className="min-w-0">
          <span
            className={`block truncate font-serif font-bold tracking-[0.22em] ${
              size === 'sm' ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
            } ${
              variant === 'light'
                ? 'text-stone-900'
                : variant === 'manga'
                  ? 'text-indigo-50'
                  : 'text-[#f6efe2]'
            }`}
          >
            BHIKMANGA
          </span>
          {subtitle && (
            <span
              className={`hidden sm:block truncate text-[10px] font-medium tracking-[0.18em] uppercase ${
                variant === 'manga'
                  ? 'text-indigo-300/80'
                  : variant === 'light'
                    ? 'text-stone-500'
                    : 'text-[#d4af7a]/85'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
