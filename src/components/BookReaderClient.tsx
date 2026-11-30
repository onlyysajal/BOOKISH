'use client';

import { useSearchParams } from 'next/navigation';
import type { Book } from '@/lib/books';
import ScrollBookReader from '@/components/ScrollBookReader';

interface BookReaderClientProps {
  book: Book;
  relatedBooks: Book[];
}

export default function BookReaderClient({
  book,
  relatedBooks,
}: BookReaderClientProps) {
  const searchParams = useSearchParams();
  const skipInitialAnimation = searchParams.get('opened') === '1';

  return (
    <ScrollBookReader
      key={book.id}
      book={book}
      relatedBooks={relatedBooks}
      skipInitialAnimation={skipInitialAnimation}
    />
  );
}
