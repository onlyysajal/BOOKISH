import type { Book } from '@/lib/books';
import { getBookSeoProfile } from '@/lib/book-seo';

export interface BookTheme {
  name: string;
  accentHex: string;
  secondaryHex: string;
  bgGradient: string;
  panelBorder: string;
  badgeBg: string;
  badgeText: string;
  aboutSummary: string;
  readingFocusHint: string;
}

const CATEGORY_THEMES: Record<string, Omit<BookTheme, 'aboutSummary'>> = {
  'Anime & Manga': {
    name: 'Cursed Energy',
    accentHex: '#ef4444',
    secondaryHex: '#7c3aed',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(153, 27, 27, 0.34), rgba(46, 16, 101, 0.42), #07050a)',
    panelBorder: 'border-red-500/30',
    badgeBg: 'bg-red-500/20',
    badgeText: 'text-red-200',
    readingFocusHint:
      'Read right-to-left like authentic Japanese manga with Pinch Zoom & Full Screen.',
  },
  'Meditation & Spirituality': {
    name: 'Sacred Lotus',
    accentHex: '#f59e0b',
    secondaryHex: '#4f46e5',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(180, 83, 9, 0.28), rgba(30, 27, 75, 0.35), #09070b)',
    panelBorder: 'border-amber-400/25',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-200',
    readingFocusHint:
      'Best read in Warm Sepia with calm page-turn sound enabled.',
  },
  'Stock Market & Finance': {
    name: 'Emerald Ledger',
    accentHex: '#10b981',
    secondaryHex: '#d97706',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(6, 95, 70, 0.3), rgba(17, 24, 39, 0.38), #070b0a)',
    panelBorder: 'border-emerald-400/25',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-200',
    readingFocusHint:
      'Use Focus Zoom (Ctrl+Wheel or +) to inspect charts and tables sharply.',
  },
  'Biography & History': {
    name: 'Heritage Crimson',
    accentHex: '#f43f5e',
    secondaryHex: '#d97706',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(136, 19, 55, 0.3), rgba(28, 20, 15, 0.4), #0b0708)',
    panelBorder: 'border-rose-400/25',
    badgeBg: 'bg-rose-500/15',
    badgeText: 'text-rose-200',
    readingFocusHint:
      'Turn pages right-to-left to journey through this life story.',
  },
  'Business & Entrepreneurship': {
    name: 'Executive Gold',
    accentHex: '#f59e0b',
    secondaryHex: '#0f766e',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(146, 64, 14, 0.3), rgba(15, 23, 42, 0.42), #090807)',
    panelBorder: 'border-amber-400/25',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-200',
    readingFocusHint:
      'Use Pinch Zoom or Full Screen mode to study frameworks cleanly.',
  },
  'Literature & Stories': {
    name: 'Velvet Ink',
    accentHex: '#c084fc',
    secondaryHex: '#db2777',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(88, 28, 135, 0.32), rgba(24, 16, 28, 0.42), #09070b)',
    panelBorder: 'border-purple-400/25',
    badgeBg: 'bg-purple-500/15',
    badgeText: 'text-purple-200',
    readingFocusHint:
      'Pair with Ambient Music for an immersive storybook session.',
  },
  'Health & Lifestyle': {
    name: 'Botanical Sage',
    accentHex: '#34d399',
    secondaryHex: '#059669',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(6, 78, 59, 0.3), rgba(14, 24, 20, 0.42), #070b09)',
    panelBorder: 'border-emerald-400/25',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-200',
    readingFocusHint:
      'Use Day or Sepia theme for bright, comfortable daytime reading.',
  },
  'Self Development': {
    name: 'Amber Catalyst',
    accentHex: '#fbbf24',
    secondaryHex: '#b45309',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(180, 83, 9, 0.28), rgba(24, 16, 10, 0.42), #0c0805)',
    panelBorder: 'border-amber-400/30',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-200',
    readingFocusHint:
      'Switch to Night or Sepia theme in Focus Zoom for distraction-free study.',
  },
  'Mental Health & Mind': {
    name: 'Midnight Clarity',
    accentHex: '#38bdf8',
    secondaryHex: '#14b8a6',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(12, 74, 110, 0.3), rgba(15, 23, 42, 0.4), #070a0e)',
    panelBorder: 'border-sky-400/25',
    badgeBg: 'bg-sky-500/15',
    badgeText: 'text-sky-200',
    readingFocusHint:
      'Tap Voice at the top anytime to listen to the current page aloud.',
  },
  'Network Marketing': {
    name: 'Royal Sapphire',
    accentHex: '#818cf8',
    secondaryHex: '#f59e0b',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(49, 46, 129, 0.32), rgba(17, 15, 36, 0.4), #08070d)',
    panelBorder: 'border-indigo-400/25',
    badgeBg: 'bg-indigo-500/15',
    badgeText: 'text-indigo-200',
    readingFocusHint:
      'Swipe right-to-left smoothly across chapters on mobile or desktop.',
  },
  'New Arrivals': {
    name: 'Gilded Edition',
    accentHex: '#fb923c',
    secondaryHex: '#eab308',
    bgGradient:
      'radial-gradient(ellipse at top, rgba(154, 52, 18, 0.28), rgba(26, 16, 10, 0.4), #0c0806)',
    panelBorder: 'border-orange-400/25',
    badgeBg: 'bg-orange-500/15',
    badgeText: 'text-orange-200',
    readingFocusHint:
      'Freshly curated addition to the BOOKISH digital reading room.',
  },
};

export function getBookTheme(book: Book): BookTheme {
  const base = CATEGORY_THEMES[book.category] || {
    name: 'Classic Mahogany',
    accentHex: book.spineColor || '#d97706',
    secondaryHex: '#fbbf24',
    bgGradient: `radial-gradient(ellipse at top, ${book.spineColor}55, rgba(18, 12, 8, 0.55), #0b0806)`,
    panelBorder: 'border-amber-300/25',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-200',
    readingFocusHint:
      'Swipe right-to-left or use Focus Zoom for crisp magnification.',
  };

  const seo = getBookSeoProfile(book);
  const aboutSummary = seo.summary;

  return {
    ...base,
    aboutSummary,
  };
}
