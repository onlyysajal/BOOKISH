'use client';

import type { Book } from '@/lib/books';

export interface ReadingProgressEntry {
  bookId: string;
  slug: string;
  title: string;
  page: number;
  numPages: number;
  updatedAt: number;
}

const FAV_KEY = 'bhikmanga_favorites_v1';
const PROG_KEY = 'bhikmanga_progress_v1';
const STORAGE_EVT = 'bhikmanga:storage-sync';

const AUTHOR_HINTS: [RegExp, string][] = [
  [/jujutsu kaisen|\bjjk\b/i, 'Gege Akutami'],
  [/spy\s*x\s*family/i, 'Tatsuya Endo'],
  [/george orwell|animal farm|1984/i, 'George Orwell'],
  [/12 rules/i, 'Jordan B. Peterson'],
  [/kautilya|kauitilya|earthshastra|arthashastra/i, 'Kautilya (Chanakya)'],
  [/chanakya/i, 'Acharya Chanakya'],
  [/aanandmath|anandmath/i, 'Bankim Chandra Chatterjee'],
  [/rashmi/i, 'Rashmi Bansal'],
  [/7 adatein|7 habits/i, 'Stephen R. Covey'],
  [/rich dad|ameer baap/i, 'Robert T. Kiyosaki'],
  [/soch se ameer|think and grow rich/i, 'Napoleon Hill'],
  [/ramayana/i, 'Maharishi Valmiki'],
  [/gita|bhagavad/i, 'Vedic Heritage'],
  [/osho|samadhi/i, 'Osho'],
  [/vivekananda/i, 'Swami Vivekananda'],
  [/premchand|godan|gaban|kafan/i, 'Munshi Premchand'],
  [/unposted letter|apreshit/i, 'Mahatria Ra'],
  [/message to garcia/i, 'Elbert Hubbard'],
  [/45 second/i, 'Don Failla'],
  [/art of happiness/i, 'Dalai Lama'],
  [/einstein/i, 'Albert Einstein Archive'],
  [/dhirubhai|धीरुभाई/i, 'Dhirubhai Ambani Story'],
  [/carnegie/i, 'Andrew Carnegie Story'],
  [/atomic habits/i, 'James Clear'],
  [/deep work/i, 'Cal Newport'],
  [/sapiens/i, 'Yuval Noah Harari'],
  [/alchemist/i, 'Paulo Coelho'],
];

export interface BookCardMeta {
  cleanTitle: string;
  author: string;
  genre: string;
  rating: string;
}

export function getBookCardMeta(book: Book): BookCardMeta {
  const cleanTitle = book.title
    .replace(/\s*\(Hindi Edition\)/gi, '')
    .replace(/\s*\(Hindi\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  let author = '';
  for (const [pattern, matchAuthor] of AUTHOR_HINTS) {
    if (pattern.test(book.title) || pattern.test(book.fileName)) {
      author = matchAuthor;
      break;
    }
  }
  if (!author) {
    author =
      book.language.toLowerCase().includes('hindi')
        ? 'Curated Hindi Edition'
        : 'BHIKMANGA Editorial';
  }

  // Deterministic editorial curation score between 4.6 and 4.9
  let hash = 0;
  for (let i = 0; i < book.id.length; i++) {
    hash = (hash * 31 + book.id.charCodeAt(i)) | 0;
  }
  const decimals = ['4.6', '4.7', '4.8', '4.8', '4.9'];
  const rating = decimals[Math.abs(hash) % decimals.length];

  return {
    cleanTitle,
    author,
    genre: book.category,
    rating,
  };
}

export function getFavoritesSnapshot(): string {
  try {
    return localStorage.getItem(FAV_KEY) || '[]';
  } catch {
    return '[]';
  }
}

export function getProgressSnapshot(): string {
  try {
    return localStorage.getItem(PROG_KEY) || '{}';
  } catch {
    return '{}';
  }
}

export function getEmptyArraySnapshot(): string {
  return '[]';
}

export function getEmptyObjectSnapshot(): string {
  return '{}';
}

export function subscribeReaderStorage(cb: () => void): () => void {
  const onEvt = () => cb();
  window.addEventListener('storage', onEvt);
  window.addEventListener(STORAGE_EVT, onEvt);
  return () => {
    window.removeEventListener('storage', onEvt);
    window.removeEventListener(STORAGE_EVT, onEvt);
  };
}

export function toggleFavoriteBook(bookId: string): string[] {
  try {
    const cur = JSON.parse(getFavoritesSnapshot()) as string[];
    const set = new Set(Array.isArray(cur) ? cur : []);
    if (set.has(bookId)) set.delete(bookId);
    else set.add(bookId);
    const next = Array.from(set);
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(STORAGE_EVT));
    return next;
  } catch {
    return [];
  }
}

export function saveReadingProgress(entry: ReadingProgressEntry): void {
  try {
    const raw = JSON.parse(getProgressSnapshot()) as Record<
      string,
      ReadingProgressEntry
    >;
    const map = raw && typeof raw === 'object' ? raw : {};
    map[entry.bookId] = entry;
    // Retain most recent 30 books so storage stays compact
    const sorted = Object.values(map)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 30);
    const trimmed: Record<string, ReadingProgressEntry> = {};
    for (const item of sorted) trimmed[item.bookId] = item;
    localStorage.setItem(PROG_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event(STORAGE_EVT));
  } catch {
    // Ignore storage quota errors
  }
}
