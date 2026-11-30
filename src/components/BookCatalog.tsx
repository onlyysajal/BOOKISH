'use client';

import { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Sparkles,
  X,
  Lock,
  ScrollText,
  Eye,
} from 'lucide-react';
import type { Book } from '@/lib/books';
import LibraryScene from '@/components/three/LibraryScene';
import BookOpenAnimation from '@/components/three/BookOpenAnimation';
import Navbar from '@/components/Navbar';
import RequestBookSection from '@/components/RequestBookSection';

interface BookCatalogProps {
  books: Book[];
  categories: { name: string; count: number }[];
}

export default function BookCatalog({ books, categories }: BookCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [readMode, setReadMode] = useState(false);
  const [openingBook, setOpeningBook] = useState<Book | null>(null);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCat =
        selectedCategory === 'All' || book.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.fileName.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [books, query, selectedCategory]);

  const handleOpenBook = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => {
      // Preserve middle-click / Ctrl+click / Cmd+click new-tab behavior
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      setOpeningBook(book);
    },
    []
  );

  const handleAnimationComplete = useCallback(() => {
    if (!openingBook) return;
    router.push(`/books/${openingBook.slug}?opened=1`);
  }, [openingBook, router]);

  return (
    <>
      <LibraryScene dimmed={readMode} />

      {openingBook && (
        <BookOpenAnimation
          bookId={openingBook.id}
          title={openingBook.title}
          spineColor={openingBook.spineColor}
          onComplete={handleAnimationComplete}
        />
      )}

      <Navbar
        totalBooks={books.length}
        readMode={readMode}
        onToggleReadMode={() => setReadMode((v) => !v)}
      />

      <main className="relative z-10 flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl rounded-3xl border border-amber-200/15 bg-[#120c08]/75 p-7 text-center shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-500/10 px-3.5 py-1 text-xs font-medium tracking-wider text-amber-200 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              3D Serverless Digital Library
            </div>

            <h1 className="font-serif text-4xl font-bold tracking-tight text-amber-50 sm:text-5xl lg:text-6xl">
              Step Inside the Living Library
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-amber-100/80 sm:text-base">
              Browse {books.length} curated books across philosophy, self-growth,
              biography, spirituality, finance, and literature. Click any volume
              to watch it open in 3D and read seamlessly by scrolling in our
              protected Read Mode.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs text-amber-200/85">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/35 px-3 py-1.5">
                <ScrollText className="h-3.5 w-3.5 text-amber-300" />
                Scroll-Only Reading
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/35 px-3 py-1.5">
                <Eye className="h-3.5 w-3.5 text-amber-300" />
                Distraction-Free Read Mode
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/35 px-3 py-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-300" />
                No-Download &amp; Anti-Screenshot Guard
              </span>
            </div>

            {/* Search bar */}
            <div className="relative mt-7">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-amber-300/70" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any book by title or topic (English or हिंदी)..."
                aria-label="Search books"
                className="w-full rounded-2xl border border-amber-200/20 bg-black/50 py-3.5 pr-11 pl-11 text-sm text-amber-50 placeholder:text-amber-200/45 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-amber-200/70 hover:bg-amber-500/20 hover:text-amber-50"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filters */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === 'All'
                  ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md shadow-amber-500/25'
                  : 'border-amber-200/15 bg-[#140d09]/70 text-amber-100/85 backdrop-blur-md hover:border-amber-300/40'
              }`}
            >
              All Books ({books.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.name
                    ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md shadow-amber-500/25'
                    : 'border-amber-200/15 bg-[#140d09]/70 text-amber-100/85 backdrop-blur-md hover:border-amber-300/40'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        </section>

        {/* Books Grid — Picture & Name of every book */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between text-xs text-amber-200/75">
            <span>
              Showing <strong className="text-amber-100">{filteredBooks.length}</strong>{' '}
              {filteredBooks.length === 1 ? 'book' : 'books'}
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            </span>
            <span>Click any cover to open in 3D Reader</span>
          </div>

          {filteredBooks.length === 0 ? (
            <div className="rounded-3xl border border-amber-200/15 bg-[#120c08]/80 p-12 text-center backdrop-blur-xl">
              <p className="font-serif text-2xl text-amber-100">
                No matching books found on the shelves
              </p>
              <p className="mt-2 text-sm text-amber-200/70">
                Try another keyword or request this book below and we&apos;ll add it to the archive.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('All');
                  }}
                  className="rounded-full border border-amber-300/30 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/20"
                >
                  Reset Filters
                </button>
                <a
                  href="#request-book"
                  className="rounded-full bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300"
                >
                  Request This Book
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredBooks.map((book) => (
                <Link
                  key={book.id}
                  href={`/books/${book.slug}`}
                  onClick={(e) => handleOpenBook(e, book)}
                  className="book-card-perf group relative flex flex-col overflow-hidden rounded-2xl border border-amber-200/15 bg-[#140e0a]/80 p-2.5 shadow-xl shadow-black/50 backdrop-blur-md transition duration-300 hover:-translate-y-1.5 hover:border-amber-300/45 hover:bg-[#1c130d]/90 hover:shadow-amber-950/60"
                >
                  <div className="relative aspect-[3/4.2] w-full overflow-hidden rounded-xl border border-amber-200/10 bg-[#1b120c]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/cover/${encodeURIComponent(book.id)}`}
                      alt={book.title}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105 select-none"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15 opacity-60 transition group-hover:opacity-85" />
                    <span className="absolute top-2 left-2 rounded-full border border-amber-200/20 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur-sm">
                      {book.category}
                    </span>
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2.5 py-1 text-[10px] font-semibold text-stone-950 opacity-0 shadow transition duration-300 group-hover:opacity-100">
                      <BookOpen className="h-3 w-3" />
                      Open
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-1 flex-col justify-between px-1 pb-1">
                    <h2 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-amber-50 group-hover:text-amber-200">
                      {book.title}
                    </h2>
                    <span className="mt-1.5 text-[11px] text-amber-300/65">
                      {book.language}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Contact / Request a Book Section */}
        <RequestBookSection />
      </main>

      <footer className="relative z-10 border-t border-amber-200/10 bg-[#0d0805]/85 py-6 text-center text-xs text-amber-200/60 backdrop-blur-md">
        <p>
          BOOKISH — Serverless 3D Library &amp; Protected Scroll Reader • Built
          with Next.js &amp; Three.js
        </p>
      </footer>
    </>
  );
}
