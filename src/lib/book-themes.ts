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
  name: 'BHIKMANGA Obsidian Sanctuary',
  accentHex: '#d4af7a',
  secondaryHex: '#f6efe2',
  bgGradient:
    'radial-gradient(ellipse at top, rgba(212, 175, 122, 0.14), rgba(10, 14, 23, 0.85), #06070b)',
  panelBorder: 'border-[#d4af7a]/25',
  badgeBg: 'bg-[#d4af7a]/15',
  badgeText: 'text-[#e8cb9b]',
  readingFocusHint:
    'Swipe right-to-left, pinch to zoom, or toggle Full Screen for distraction-free reading.',
};

/**
 * Returns one consistent, uniform BHIKMANGA theme for every book and manga.
 */
export function getBookTheme(book: Book): BookTheme {
  const seo = getBookSeoProfile(book);
  return {
    ...UNIFIED_LIBRARY_THEME,
    aboutSummary: seo.summary,
  };
}
