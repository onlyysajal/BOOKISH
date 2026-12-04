'use client';

import { startTransition, useMemo, useState, useCallback, useEffect, useRef } from 'react';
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
  Info,
  Music,
} from 'lucide-react';
import type { Book } from '@/lib/books';
import { getBookTheme } from '@/lib/book-themes';
import {
  playBookOpenSound,
  playMangaSectionVoice,
  preloadMangaSectionVoice,
  unlockAudio,
} from '@/lib/page-sound';
import LibraryScene from '@/components/three/LibraryScene';
import { CyberIntroOverlay } from '@/components/three/CyberIntroOverlay';
import Navbar from '@/components/Navbar';
import RequestBookSection from '@/components/RequestBookSection';
import { RealmTransitionOverlay } from '@/components/RealmTransitionOverlay';

interface BookCatalogProps {
  books: Book[];
  categories: { name: string; count: number }[];
}

const INITIAL_BATCH = 10;
const BATCH_INCREMENT = 12;

function BookCoverCard({
  book,
  onOpen,
  onAbout,
  compact = false,
  dayMode = false,
  priority = false,
}: {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  onAbout: (e: React.MouseEvent<HTMLButtonElement>, book: Book) => void;
  compact?: boolean;
  dayMode?: boolean;
  priority?: boolean;
}) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [shouldLoadImg, setShouldLoadImg] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(
    book.coverUrl ||
      (book.localPath
        ? `/api/cover/${encodeURIComponent(book.id)}`
        : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`)
  );

  useEffect(() => {
    if (!shouldLoadImg) return;
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) {
      queueMicrotask(() => setLoaded(true));
    } else if (!imgSrc.startsWith('/api/cover/')) {
      queueMicrotask(() => setImgSrc(`/api/cover/${encodeURIComponent(book.id)}`));
    } else {
      queueMicrotask(() => setLoaded(true));
    }
  }, [shouldLoadImg, book.id, imgSrc]);

  useEffect(() => {
    if (shouldLoadImg) return;
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoadImg(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '160px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadImg]);

  return (
    <Link
      ref={cardRef}
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      className={`book-card-perf group relative flex flex-col overflow-hidden rounded-xl border p-2 shadow-lg transition-transform duration-200 active:scale-[0.98] hover:-translate-y-1 ${
        dayMode
          ? 'border-slate-900/10 bg-white/95 text-slate-900 shadow-slate-900/10 hover:border-sky-500/50'
          : 'border-cyan-200/15 bg-[#0a1324]/92 text-slate-50 shadow-black/55 hover:border-teal-400/55'
      } ${compact ? 'w-36 sm:w-44 shrink-0' : 'w-full'}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-cyan-900/20 bg-[#0d182d]">
        {!loaded && (
          <div className="bookish-shimmer absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-teal-400/35 bg-black/40 text-teal-300 animate-pulse">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="line-clamp-2 font-serif text-[11px] font-medium text-cyan-200/75">
              {book.title}
            </span>
          </div>
        )}
        {shouldLoadImg && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={imgRef}
            src={imgSrc}
            alt={book.title}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'low'}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => {
              const fallback = `/api/cover/${encodeURIComponent(book.id)}`;
              if (imgSrc !== fallback) {
                setImgSrc(fallback);
              } else {
                setLoaded(true);
              }
            }}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] select-none ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/55 to-transparent"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-teal-400/75"
        />

        <span className="absolute top-1.5 left-1.5 max-w-[72%] truncate rounded-md border border-cyan-200/15 bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-cyan-200">
          {book.category}
        </span>

        <button
          type="button"
          aria-label={`About ${book.title}`}
          onClick={(e) => onAbout(e, book)}
          className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-cyan-200/25 bg-black/75 text-cyan-200 hover:bg-teal-400 hover:text-slate-950 transition"
          title="About this book"
        >
          <Info className="h-3.5 w-3.5" />
        </button>

        <span className="hidden sm:inline-flex absolute right-2 bottom-2.5 items-center gap-1 rounded-full bg-teal-400 px-2.5 py-1 text-[10px] font-semibold text-slate-950 opacity-0 shadow-md transition duration-200 group-hover:opacity-100">
          <BookOpen className="h-3 w-3" />
          Open
        </span>
      </div>

      <div className="mt-2 flex flex-1 flex-col justify-between px-0.5 pb-0.5">
        <h3
          className={`line-clamp-2 font-serif text-[13px] sm:text-sm font-semibold leading-snug ${
            dayMode
              ? 'text-slate-900 group-hover:text-sky-700'
              : 'text-slate-50 group-hover:text-teal-200'
          }`}
        >
          {book.title}
        </h3>
        <span
          className={`mt-1 text-[10px] tracking-wide ${
            dayMode ? 'text-slate-500' : 'text-cyan-300/75'
          }`}
        >
          {book.language} Edition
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
  const [dayMode, setDayMode] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [aboutBook, setAboutBook] = useState<Book | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [realmOrigin, setRealmOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const [enteringManga, setEnteringManga] = useState(false);
  const [cyberDone, setCyberDone] = useState(false);
  const handleCyberComplete = useCallback(() => setCyberDone(true), []);
  const navigatedToMangaRef = useRef(false);
  const fallbackToMangaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Pre-warm /manga route and reset stale Activity/BFCache transition state
  useEffect(() => {
    router.prefetch('/manga');
    preloadMangaSectionVoice();
    queueMicrotask(() => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    });
    const handlePageShow = () => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      if (fallbackToMangaTimerRef.current) {
        clearTimeout(fallbackToMangaTimerRef.current);
      }
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
  }, [router]);

  // Open request popup automatically if user navigated to /#request-book
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#request-book') {
      queueMicrotask(() => setRequestModalOpen(true));
    }
  }, []);

  // Pre-warm pdfjs-dist chunk lazily after initial mount so opening any book is instant
  useEffect(() => {
    const t = setTimeout(() => {
      import('pdfjs-dist').catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, []);

  const featuredBooks = useMemo(() => {
    const picks = books.filter((b) =>
      /12 rules|animal farm|earthshastra|arise|rich|ramayana|gita|chanakya|ambani|buddha/i.test(
        b.title
      )
    );
    return (picks.length >= 8 ? picks : books).slice(0, 8);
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

  // Always lazy-paginate so filtering or browsing never loads all 352 books at once
  const displayedBooks = useMemo(() => {
    return filteredBooks.slice(0, visibleCount);
  }, [filteredBooks, visibleCount]);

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
      { rootMargin: '180px 0px' }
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
      unlockAudio();
      playBookOpenSound();
      setShowSuggestions(false);
      setAboutBook(null);
      // Navigate immediately so PDF loading starts at t=0 without waiting!
      router.push(`/books/${book.slug}`);
    },
    [router]
  );

  const handleAboutBook = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, book: Book) => {
      e.preventDefault();
      e.stopPropagation();
      setAboutBook(book);
    },
    []
  );

  const handleEnterManga = useCallback(
    (origin: { x: number; y: number }) => {
      if (enteringManga) return;
      unlockAudio();
      playMangaSectionVoice();
      router.prefetch('/manga');
      setShowSuggestions(false);
      setAboutBook(null);
      setRealmOrigin(origin);
      setEnteringManga(true);
    },
    [enteringManga, router]
  );

  const handleEnterMangaComplete = useCallback(() => {
    if (navigatedToMangaRef.current) return;
    navigatedToMangaRef.current = true;
    startTransition(() => {
      router.push('/manga');
    });
    fallbackToMangaTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/manga') {
        window.location.assign('/manga');
      }
    }, 1100);
  }, [router]);

  const aboutTheme = aboutBook ? getBookTheme(aboutBook) : null;

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        dayMode ? 'text-slate-900' : 'text-slate-50'
      }`}
    >
      {!cyberDone && <CyberIntroOverlay onComplete={handleCyberComplete} />}
      <LibraryScene dimmed={readMode} paused={enteringManga || !cyberDone} dayMode={dayMode} />

      {/* About Book Modal */}
      {aboutBook && aboutTheme && (
        <div
          onClick={() => setAboutBook(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: aboutTheme.bgGradient }}
            className={`w-full max-w-lg rounded-3xl border ${aboutTheme.panelBorder} p-6 text-slate-50 shadow-2xl`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    aboutBook.coverUrl ||
                    (aboutBook.localPath
                      ? `/api/cover/${encodeURIComponent(aboutBook.id)}`
                      : `https://lh3.googleusercontent.com/d/${encodeURIComponent(aboutBook.id)}=w320`)
                  }
                  alt={aboutBook.title}
                  referrerPolicy="no-referrer"
                  className="h-28 w-20 rounded-xl border border-cyan-200/20 object-cover shadow-lg"
                />
                <div>
                  <span className="inline-block rounded-full bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">
                    {aboutBook.category}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-slate-50">
                    {aboutBook.title}
                  </h3>
                  <p className="mt-1 text-xs text-cyan-200/75">
                    {aboutBook.language} Edition
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAboutBook(null)}
                aria-label="Close About"
                className="rounded-full p-1.5 text-cyan-200/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-black/45 p-4 text-xs sm:text-sm leading-relaxed text-slate-200/85">
              <p className="font-semibold text-teal-200 mb-1">
                About This Volume
              </p>
              <p>{aboutTheme.aboutSummary}</p>
              <p className="mt-2 text-xs text-cyan-300/80">
                Tip: {aboutTheme.readingFocusHint}
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAboutBook(null)}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-white/10"
              >
                Close
              </button>
              <Link
                href={`/books/${aboutBook.slug}`}
                onClick={(e) => handleOpenBook(e, aboutBook)}
                style={{ backgroundColor: aboutTheme.accentHex }}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-stone-950 shadow-lg transition hover:brightness-110"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open &amp; Read Now
              </Link>
            </div>
          </div>
        </div>
      )}

      <Navbar
        totalBooks={books.length}
        readMode={readMode}
        dayMode={dayMode}
        onToggleReadMode={() => setReadMode((v) => !v)}
        onToggleDayMode={() => setDayMode((v) => !v)}
        onOpenRequestModal={() => setRequestModalOpen(true)}
        onSwitchRealm={handleEnterManga}
      />

      {enteringManga && (
        <RealmTransitionOverlay
          mode="to-manga"
          origin={realmOrigin}
          onComplete={handleEnterMangaComplete}
        />
      )}

      {/* Popup modal shown only when user clicks Request Book */}
      <RequestBookSection
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        dayMode={dayMode}
      />

      {!enteringManga && (
        <main className="relative z-10 flex-1">
        {/* Redesigned Split-Command Editorial Sanctuary Hero */}
        <section
          id="search-books"
          className="mx-auto max-w-7xl px-3 pt-5 pb-6 sm:px-6 sm:pt-8 lg:px-8"
        >
          <div
            className={`grid gap-5 rounded-2xl sm:rounded-3xl border p-5 sm:p-7 shadow-2xl backdrop-blur-md transition-colors duration-300 lg:grid-cols-12 lg:items-center ${
              dayMode
                ? 'border-slate-900/10 bg-white/90 text-slate-900 shadow-slate-900/10'
                : 'border-cyan-300/20 bg-[#08101f]/88 text-slate-50 shadow-black/70'
            }`}
          >
            {/* Left Command Column */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              <div
                className={`mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase ${
                  dayMode
                    ? 'border-sky-600/25 bg-sky-50 text-sky-900'
                    : 'border-teal-400/35 bg-teal-500/15 text-teal-200'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-400" />
                BOOKISH Digital Sanctuary • {books.length} Books
              </div>

              <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-5xl lg:text-[3.15rem] lg:leading-[1.06]">
                Read Timeless Books in 3D
              </h1>

              <p
                className={`mt-2.5 max-w-xl text-xs leading-relaxed sm:text-sm ${
                  dayMode ? 'text-slate-600' : 'text-slate-300/85'
                }`}
              >
                Command your library by voice (&ldquo;next&rdquo;, &ldquo;turn the page&rdquo;, &ldquo;aage&rdquo;), explore {categories.length} curated shelves, or enter the cursed Manga realm.
              </p>

              {/* Search Bar */}
              <div className="relative mt-5 w-full">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-4 h-4 w-4 sm:h-5 sm:w-5 text-teal-400" />
                  <input
                    type="search"
                    value={query}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisibleCount(INITIAL_BATCH);
                      setShowSuggestions(true);
                    }}
                    placeholder="Search any book by name, topic, or हिंदी / English title..."
                    aria-label="Search books"
                    className={`w-full rounded-xl sm:rounded-2xl border py-3.5 pr-11 pl-11 sm:pl-12 text-sm shadow-inner focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-400/25 ${
                      dayMode
                        ? 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400'
                        : 'border-cyan-300/30 bg-[#040914]/85 text-slate-50 placeholder:text-slate-400'
                    }`}
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3 rounded-full p-1.5 text-teal-400 hover:bg-teal-400/20"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {showSuggestions && quickSuggestions.length > 0 && (
                  <div
                    className={`absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border shadow-2xl ${
                      dayMode
                        ? 'border-slate-200 bg-white text-slate-900'
                        : 'border-cyan-300/25 bg-[#091224]/98 text-slate-50'
                    }`}
                  >
                    <div className="border-b border-teal-500/15 px-4 py-2 text-[11px] font-medium tracking-wider text-teal-400 uppercase">
                      Instant Matches ({filteredBooks.length})
                    </div>
                    <ul className="divide-y divide-teal-500/10">
                      {quickSuggestions.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/books/${item.slug}`}
                            onClick={(e) => handleOpenBook(e, item)}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-teal-500/15"
                          >
                            <span className="truncate font-serif font-medium">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[11px] text-teal-500 dark:text-teal-300">
                              {item.category} →
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
                {[
                  { icon: BookOpen, label: 'RTL Pages' },
                  { icon: Music, label: 'Ambient Music' },
                  { icon: Volume2, label: 'Voice Turn & TTS' },
                  { icon: Eye, label: 'Focus Zoom' },
                  { icon: Lock, label: 'Protected' },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                      dayMode
                        ? 'border-slate-200 bg-slate-100 text-slate-700'
                        : 'border-cyan-200/15 bg-[#050b16]/75 text-cyan-100/90'
                    }`}
                  >
                    <Icon className="h-3 w-3 text-teal-400" />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Spotlight Showcase Column */}
            <div
              className={`lg:col-span-5 rounded-2xl border p-4 ${
                dayMode
                  ? 'border-slate-200 bg-slate-50/90'
                  : 'border-cyan-200/15 bg-[#050b16]/70'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">
                  Spotlight Picks
                </span>
                <span className="text-[11px] text-cyan-300/75">1-Click Read</span>
              </div>
              <div className="space-y-2.5">
                {featuredBooks.slice(0, 3).map((spot) => (
                  <Link
                    key={`spot-${spot.id}`}
                    href={`/books/${spot.slug}`}
                    onClick={(e) => handleOpenBook(e, spot)}
                    className={`group flex items-center gap-3 rounded-xl border p-2 transition hover:-translate-y-0.5 ${
                      dayMode
                        ? 'border-slate-200 bg-white hover:border-sky-400'
                        : 'border-cyan-200/10 bg-[#0b1528]/90 hover:border-teal-400/50'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        spot.coverUrl ||
                        (spot.localPath
                          ? `/api/cover/${encodeURIComponent(spot.id)}`
                          : `https://lh3.googleusercontent.com/d/${encodeURIComponent(spot.id)}=w160`)
                      }
                      alt={spot.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-10 shrink-0 rounded-md object-cover shadow"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-sm font-semibold group-hover:text-teal-300 transition">
                        {spot.title}
                      </p>
                      <p className="truncate text-[11px] text-cyan-300/75">
                        {spot.category} • {spot.language}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-teal-400/80 transition group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Featured Curated Shelf */}
        {selectedCategory === 'All' && !query.trim() && (
          <section className="mx-auto max-w-7xl px-3 pb-8 sm:px-6 lg:px-8">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2
                  className={`font-serif text-xl sm:text-2xl font-bold ${
                    dayMode ? 'text-slate-900' : 'text-slate-50'
                  }`}
                >
                  Curated Midnight Shelf
                </h2>
                <p
                  className={`text-xs ${
                    dayMode ? 'text-slate-600' : 'text-cyan-200/75'
                  }`}
                >
                  Tap any cover to open fast, or tap (i) for its About summary
                </p>
              </div>
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-xs ${
                  dayMode ? 'text-sky-700' : 'text-teal-300/85'
                }`}
              >
                Swipe shelf <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="bookish-no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto pb-2">
              {featuredBooks.map((book, idx) => (
                <BookCoverCard
                  key={`feat-${book.id}`}
                  book={book}
                  onOpen={handleOpenBook}
                  onAbout={handleAboutBook}
                  compact
                  dayMode={dayMode}
                  priority={idx < 4}
                />
              ))}
            </div>
          </section>
        )}

        {/* Category Filter Bar */}
        <section className="mx-auto max-w-7xl px-3 pb-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto bookish-no-scrollbar pb-1">
            <span
              className={`inline-flex shrink-0 items-center gap-1 text-xs font-semibold pr-1 ${
                dayMode ? 'text-slate-800' : 'text-teal-300/85'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Shelves:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setVisibleCount(INITIAL_BATCH);
              }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === 'All'
                  ? 'border-teal-400 bg-teal-400 text-slate-950 shadow-md'
                  : dayMode
                    ? 'border-slate-300 bg-white/90 text-slate-800 hover:bg-sky-50'
                    : 'border-cyan-200/15 bg-[#091224]/85 text-slate-100/90 hover:border-teal-300/40'
              }`}
            >
              All ({books.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setVisibleCount(INITIAL_BATCH);
                }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.name
                    ? 'border-teal-400 bg-teal-400 text-slate-950 shadow-md'
                    : dayMode
                      ? 'border-slate-300 bg-white/90 text-slate-800 hover:bg-sky-50'
                      : 'border-cyan-200/15 bg-[#091224]/85 text-slate-100/90 hover:border-teal-300/40'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        </section>

        {/* All Books Grid */}
        <section className="mx-auto max-w-7xl px-3 pb-16 sm:px-6 lg:px-8">
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-2 text-xs ${
              dayMode ? 'text-slate-700 font-medium' : 'text-cyan-200/80'
            }`}
          >
            <span>
              Showing <strong>{displayedBooks.length}</strong> of{' '}
              <strong>{filteredBooks.length}</strong> volumes
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
            </span>
            {displayedBooks.length < filteredBooks.length && (
              <button
                type="button"
                onClick={() => setVisibleCount(filteredBooks.length)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  dayMode
                    ? 'border-sky-600/30 bg-white text-sky-900 hover:bg-sky-50'
                    : 'border-teal-300/30 bg-teal-500/15 text-teal-100 hover:bg-teal-500/25'
                }`}
              >
                Show All {filteredBooks.length} Books
              </button>
            )}
          </div>

          {filteredBooks.length === 0 ? (
            <div
              className={`rounded-2xl border p-10 text-center ${
                dayMode
                  ? 'border-slate-200 bg-white/95 text-slate-900'
                  : 'border-cyan-200/15 bg-[#08101f]/90 text-slate-50'
              }`}
            >
              <p className="font-serif text-2xl">
                No matching books found on the shelves
              </p>
              <p className="mt-2 text-sm opacity-75">
                Submit the book name in the request form above and we will add it to the archive.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('All');
                  }}
                  className="rounded-full border border-teal-400/35 px-4 py-2 text-xs font-medium hover:bg-teal-500/20"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="rounded-full bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300"
                >
                  Request This Book
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {displayedBooks.map((book, idx) => (
                  <BookCoverCard
                    key={book.id}
                    book={book}
                    onOpen={handleOpenBook}
                    onAbout={handleAboutBook}
                    dayMode={dayMode}
                    priority={idx < 6}
                  />
                ))}
              </div>

              {displayedBooks.length < filteredBooks.length && (
                <div
                  ref={loadMoreRef}
                  className="mt-8 flex flex-col items-center justify-center gap-3 py-4"
                >
                  <div className="bookish-enhanced-book scale-[0.55]" aria-hidden="true">
                    <div className="bookish-enhanced-cover-left" />
                    <div className="bookish-enhanced-cover-right" />
                    <div className="bookish-enhanced-spine" />
                    <div className="bookish-enhanced-leaf leaf-1" />
                    <div className="bookish-enhanced-leaf leaf-2" />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((c) =>
                        Math.min(filteredBooks.length, c + BATCH_INCREMENT)
                      )
                    }
                    className={`rounded-full border px-6 py-2.5 text-xs font-semibold transition ${
                      dayMode
                        ? 'border-slate-300 bg-white/95 text-slate-900 hover:bg-sky-50'
                        : 'border-teal-300/30 bg-[#0b1528]/92 text-teal-100 hover:bg-teal-500/20'
                    }`}
                  >
                    Scroll or Tap to Load More ({filteredBooks.length - displayedBooks.length}{' '}
                    remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      )}

      <footer
        className={`relative z-10 border-t py-6 px-4 text-center text-xs ${
          dayMode
            ? 'border-slate-200 bg-[#f0f6fc]/95 text-slate-600'
            : 'border-cyan-200/10 bg-[#050a14]/92 text-cyan-200/70'
        }`}
      >
        <p>
          BOOKISH — 3D Interactive Serverless Digital Library &amp; Protected Reader • Built with Next.js &amp; Three.js
        </p>
      </footer>
    </div>
  );
}
