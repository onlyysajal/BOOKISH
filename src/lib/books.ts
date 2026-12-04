import rawBooks from '@/data/books.json';

export interface Book {
  id: string;
  slug: string;
  title: string;
  fileName: string;
  category: string;
  language: string;
  spineColor: string;
  localPath?: string;
  localSize?: number;
  coverUrl?: string;
}

export const BOOKS: Book[] = rawBooks as Book[];

const booksBySlug = new Map<string, Book>(BOOKS.map((b) => [b.slug, b]));
const booksById = new Map<string, Book>(BOOKS.map((b) => [b.id, b]));

export function getBookBySlug(slug: string): Book | undefined {
  return booksBySlug.get(slug);
}

export function getBookById(id: string): Book | undefined {
  return booksById.get(id);
}

export function getCategories(): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const book of BOOKS) {
    counts.set(book.category, (counts.get(book.category) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function getRelatedBooks(book: Book, limit = 6): Book[] {
  const sameCategory = BOOKS.filter(
    (b) => b.id !== book.id && b.category === book.category
  );
  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }
  const rest = BOOKS.filter(
    (b) => b.id !== book.id && b.category !== book.category
  );
  return [...sameCategory, ...rest].slice(0, limit);
}
