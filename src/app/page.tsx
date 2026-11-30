import { BOOKS, getCategories } from '@/lib/books';
import BookCatalog from '@/components/BookCatalog';

export default function HomePage() {
  const categories = getCategories();
  return <BookCatalog books={BOOKS} categories={categories} />;
}
