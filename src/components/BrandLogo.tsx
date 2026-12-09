'use client';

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

  const frameStroke =
    variant === 'manga'
      ? '#a5b4fc'
      : variant === 'light'
        ? '#9a6b2f'
        : '#d4af7a';

  const bgTop =
    variant === 'manga' ? '#120826' : variant === 'light' ? '#18181b' : '#0b0e17';
  const bgBot =
    variant === 'manga' ? '#070312' : variant === 'light' ? '#09090b' : '#05060a';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${dim} shrink-0 rounded-xl shadow-md transition-transform duration-300 group-hover:scale-[1.04]`}
    >
      <defs>
        <linearGradient id={`bg-${variant}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="100%" stopColor={bgBot} />
        </linearGradient>
        <linearGradient id={`gold-${variant}`} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f6e6c4" />
          <stop offset="55%" stopColor={frameStroke} />
          <stop offset="100%" stopColor="#b08448" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill={`url(#bg-${variant})`} />
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="11"
        stroke={`url(#gold-${variant})`}
        strokeOpacity="0.82"
        strokeWidth="1.25"
      />
      <rect
        x="8"
        y="8"
        width="48"
        height="48"
        rx="8.5"
        stroke={frameStroke}
        strokeOpacity="0.28"
        strokeWidth="0.75"
      />
      {/* Stylized architectural serif B crest + open book leaves */}
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill={`url(#gold-${variant})`}
        fontFamily="Georgia, serif"
        fontWeight="700"
        fontSize="26"
      >
        B
      </text>
      <path
        d="M18 43.5L32 48L46 43.5"
        stroke={`url(#gold-${variant})`}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 47.5L32 51L41.5 47.5"
        stroke={frameStroke}
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
