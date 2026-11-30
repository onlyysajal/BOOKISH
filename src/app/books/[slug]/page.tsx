import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BOOKS, getBookBySlug, getRelatedBooks } from '@/lib/books';
import BookReaderClient from '@/components/BookReaderClient';

export function generateStaticParams() {
  return BOOKS.map((book) => ({
    slug: book.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) {
    return { title: 'Book Not Found' };
  }
  return {
    title: book.title,
    description: `Read "${book.title}" (${book.category}) in BOOKISH 3D Library Read Mode. Scroll-only protected reading experience.`,
    openGraph: {
      title: `${book.title} | BOOKISH`,
      description: `Read "${book.title}" in BOOKISH protected Read Mode.`,
      images: [`/api/cover/${encodeURIComponent(book.id)}`],
    },
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) {
    notFound();
  }

  const relatedBooks = getRelatedBooks(book, 6);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0b0806] text-amber-200">
          Opening {book.title}...
        </div>
      }
    >
      <BookReaderClient book={book} relatedBooks={relatedBooks} />
    </Suspense>
  );
}
