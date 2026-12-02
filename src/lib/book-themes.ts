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

const UNIFIED_LIBRARY_THEME: Omit<BookTheme, 'aboutSummary'> = {
  name: 'BOOKISH Midnight Sanctuary',
  accentHex: '#2dd4bf',
  secondaryHex: '#38bdf8',
  bgGradient:
    'radial-gradient(ellipse at top, rgba(14, 116, 144, 0.26), rgba(7, 13, 27, 0.72), #050a14)',
  panelBorder: 'border-cyan-300/25',
  badgeBg: 'bg-teal-500/15',
  badgeText: 'text-teal-200',
  readingFocusHint:
    'Swipe right-to-left, pinch to zoom, or toggle Full Screen for distraction-free reading.',
};

/**
 * Returns one consistent, uniform BOOKISH theme for every book and manga.
 */
export function getBookTheme(book: Book): BookTheme {
  const seo = getBookSeoProfile(book);
  return {
    ...UNIFIED_LIBRARY_THEME,
    aboutSummary: seo.summary,
  };
}
