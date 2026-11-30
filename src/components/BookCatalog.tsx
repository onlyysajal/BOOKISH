'use client';

import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Sparkles,
  X,
  Lock,
  Volume2,
  Eye,
  ChevronRight,
  SlidersHorizontal,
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

const INITIAL_BATCH = 30;
const BATCH_INCREMENT = 36;

function BookCoverCard({
  book,
  onOpen,
  compact = false,
}: {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  compact?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <Link
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      className={`book-card-perf group relative flex flex-col overflow-hidden rounded-xl border border-amber-200/12 bg-[#140e0a]/85 p-2 shadow-lg shadow-black/50 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-amber-400/50 hover:bg-[#1c130d]/95 ${
        compact ? 'w-36 sm:w-44 shrink-0' : 'w-full'
      }`}
    >
      {/* Kindle-style 2:3 hardcover aspect with subtle spine edge */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-amber-200/10 bg-[#1a110b] shadow-inner">
        {!loaded && <div className="bookish-shimmer absolute inset-0" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/cover/${encodeURIComponent(book.id)}`}
          alt={book.title}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] select-none ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* Subtle physical book spine crease */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/55 via-black/15 to-transparent"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10 opacity-50 transition group-hover:opacity-80" />

        <span className="absolute top-2 left-2 max-w-[84%] truncate rounded-md border border-amber-200/15 bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-200/95 backdrop-blur-sm">
          {book.category}
        </span>

        <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-semibold text-stone-950 opacity-0 shadow-md transition duration-200 group-hover:opacity-100">
          <BookOpen className="h-3 w-3" />
          Read
        </span>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col justify-between px-1 pb-1">
        <h3 className="line-clamp-2 font-serif text-[13px] sm:text-sm font-semibold leading-snug text-amber-50 group-hover:text-amber-200">
          {book.title}
        </h3>
        <span className="mt-1 text-[10px] tracking-wide text-amber-300/65">
          {book.language}
        </span>
      </div>
    </Link>
  );
}

export default function BookCatalog({ books, categories }: BookCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [readMode, setReadMode] = useState(false);
  const [openingBook, setOpeningBook] = useState<Book | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const featuredBooks = useMemo(() => {
    const picks = books.filter((b) =>
      /12 rules|animal farm|earthshastra|arise|rich|ramayana|gita|chanakya|ambani|buddha/i.test(
        b.title
      )
    );
    return (picks.length >= 8 ? picks : books).slice(0, 12);
  }, [books]);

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

  const quickSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [books, query]);

  const displayedBooks = useMemo(() => {
    if (query.trim().length > 0 || selectedCategory !== 'All') {
      return filteredBooks;
    }
    return filteredBooks.slice(0, visibleCount);
  }, [filteredBooks, query, selectedCategory, visibleCount]);

  // Progressive infinite reveal so initial paint loads fast (~30 covers) while scrolling shows all 352
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisibleCount((prev) =>
              prev >= filteredBooks.length
                ? prev
                : Math.min(filteredBooks.length, prev + BATCH_INCREMENT)
            );
          }
        }
      },
      { rootMargin: '600px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredBooks.length]);

  const handleOpenBook = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      setShowSuggestions(false);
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
        {/* Classic Kindle-Inspired Hero + Search Section */}
        <section
          id="search-books"
          className="mx-auto max-w-7xl px-3 pt-6 pb-8 sm:px-6 sm:pt-10 lg:px-8"
        >
          <div className="mx-auto max-w-4xl rounded-2xl sm:rounded-3xl border border-amber-200/15 bg-[#110b07]/82 p-5 sm:p-9 shadow-2xl shadow-black/70 backdrop-blur-xl">
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-[11px] font-medium tracking-[0.16em] text-amber-200 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Classic Kindle-Grade Serverless Library
              </div>

              <h1 className="font-serif text-3xl font-bold tracking-tight text-amber-50 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Your Personal 3D Reading Room
              </h1>

              <p className="mt-3 max-w-2xl text-xs leading-relaxed text-amber-100/75 sm:text-sm md:text-base">
                Explore {books.length} timeless titles across philosophy,
                business, biography, and spirituality. Turn pages right-to-left
                with realistic page-turn animations, crisp paper audio, and
                Focus Zoom Mode.
              </p>

              {/* Prominent Search Box */}
              <div className="relative mt-6 w-full max-w-2xl text-left">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-4 h-4 w-4 sm:h-5 sm:w-5 text-amber-300/80" />
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search any book by name, topic, or हिंदी / English title..."
                    aria-label="Search books"
                    className="w-full rounded-xl sm:rounded-2xl border border-amber-300/25 bg-black/60 py-3.5 sm:py-4 pr-11 pl-11 sm:pl-12 text-sm text-amber-50 placeholder:text-amber-200/45 shadow-inner focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3 rounded-full p-1.5 text-amber-200/70 hover:bg-amber-500/20 hover:text-amber-50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Live Kindle-style Search Suggestions Dropdown */}
                {showSuggestions && quickSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-amber-300/25 bg-[#150e09]/98 shadow-2xl backdrop-blur-xl">
                    <div className="border-b border-amber-200/10 px-4 py-2 text-[11px] font-medium tracking-wider text-amber-300/75 uppercase">
                      Instant Matches ({filteredBooks.length})
                    </div>
                    <ul className="divide-y divide-amber-200/10">
                      {quickSuggestions.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/books/${item.slug}`}
                            onClick={(e) => handleOpenBook(e, item)}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm text-amber-50 hover:bg-amber-500/15"
                          >
                            <span className="truncate font-serif font-medium">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[11px] text-amber-300/80">
                              {item.category} →
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Feature highlights */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs text-amber-200/85">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/40 px-3 py-1">
                  <BookOpen className="h-3.5 w-3.5 text-amber-300" />
                  Right-to-Left Book Pages
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/40 px-3 py-1">
                  <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                  Page-Turn Sound &amp; Voice
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/40 px-3 py-1">
                  <Eye className="h-3.5 w-3.5 text-amber-300" />
                  Focus Zoom Mode
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-black/40 px-3 py-1">
                  <Lock className="h-3.5 w-3.5 text-amber-300" />
                  No Download &amp; Anti-Screenshot
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Kindle-Style Featured Curated Shelf (shown when browsing All without active query) */}
        {selectedCategory === 'All' && !query.trim() && (
          <section className="mx-auto max-w-7xl px-3 pb-10 sm:px-6 lg:px-8">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-amber-50">
                  Kindle Curated Shelf
                </h2>
                <p className="text-xs text-amber-200/65">
                  Timeless classics ready to open in 3D
                </p>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1 text-xs text-amber-300/80">
                Swipe shelf <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="bookish-no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto pb-2">
              {featuredBooks.map((book) => (
                <BookCoverCard
                  key={`feat-${book.id}`}
                  book={book}
                  onOpen={handleOpenBook}
                  compact
                />
              ))}
            </div>
          </section>
        )}

        {/* Category Filter Bar */}
        <section className="mx-auto max-w-7xl px-3 pb-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto bookish-no-scrollbar pb-1">
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-300/80 pr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Shelves:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === 'All'
                  ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md shadow-amber-500/20'
                  : 'border-amber-200/15 bg-[#140d09]/75 text-amber-100/85 hover:border-amber-300/40'
              }`}
            >
              All ({books.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.name
                    ? 'border-amber-400 bg-amber-400 text-stone-950 shadow-md shadow-amber-500/20'
                    : 'border-amber-200/15 bg-[#140d09]/75 text-amber-100/85 hover:border-amber-300/40'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        </section>

        {/* All Books Grid — Picture & Name of every book */}
        <section className="mx-auto max-w-7xl px-3 pb-16 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200/75">
            <span>
              Showing{' '}
              <strong className="text-amber-100">{displayedBooks.length}</strong>{' '}
              of <strong className="text-amber-100">{filteredBooks.length}</strong>{' '}
              {filteredBooks.length === 1 ? 'volume' : 'volumes'}
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            </span>
            {displayedBooks.length < filteredBooks.length && (
              <button
                type="button"
                onClick={() => setVisibleCount(filteredBooks.length)}
                className="rounded-full border border-amber-300/25 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
              >
                Show All {filteredBooks.length} Books
              </button>
            )}
          </div>

          {filteredBooks.length === 0 ? (
            <div className="rounded-2xl border border-amber-200/15 bg-[#120c08]/85 p-10 text-center backdrop-blur-xl">
              <p className="font-serif text-2xl text-amber-100">
                No matching books found on the shelves
              </p>
              <p className="mt-2 text-sm text-amber-200/70">
                Try another keyword or request this book below and we&apos;ll add
                it to the library.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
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
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {displayedBooks.map((book) => (
                  <BookCoverCard
                    key={book.id}
                    book={book}
                    onOpen={handleOpenBook}
                  />
                ))}
              </div>

              {displayedBooks.length < filteredBooks.length && (
                <div
                  ref={loadMoreRef}
                  className="mt-8 flex items-center justify-center gap-3 py-4"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((c) =>
                        Math.min(filteredBooks.length, c + BATCH_INCREMENT)
                      )
                    }
                    className="rounded-full border border-amber-300/30 bg-[#160e09]/90 px-6 py-2.5 text-xs font-medium text-amber-100 hover:bg-amber-500/20"
                  >
                    Load More Books ({filteredBooks.length - displayedBooks.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Contact / Request a Book Section */}
        <RequestBookSection />
      </main>

      <footer className="relative z-10 border-t border-amber-200/10 bg-[#0d0805]/90 py-6 text-center text-xs text-amber-200/60 backdrop-blur-md">
        <p>
          BOOKISH — Classic Serverless 3D Library &amp; Protected Reader • Built
          with Next.js &amp; Three.js
        </p>
      </footer>
    </>
  );
}
