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
  name: 'BOOKISH Library',
  accentHex: '#f59e0b',
  secondaryHex: '#d97706',
  bgGradient:
    'radial-gradient(ellipse at top, rgba(146, 64, 14, 0.24), rgba(20, 13, 9, 0.65), #0b0806)',
  panelBorder: 'border-amber-300/25',
  badgeBg: 'bg-amber-500/15',
  badgeText: 'text-amber-200',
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
