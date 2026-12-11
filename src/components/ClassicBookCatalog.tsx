'use client';

import {
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Info,
  Lock,
  Music,
  Search,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type { Book } from '@/lib/books';
import { getBookTheme } from '@/lib/book-themes';
import { getCategorySlug } from '@/lib/book-seo';
import {
  getBookCardMeta,
  getEmptyArraySnapshot,
  getEmptyObjectSnapshot,
  getFavoritesSnapshot,
  getProgressSnapshot,
  subscribeReaderStorage,
  toggleFavoriteBook,
  type ReadingProgressEntry,
} from '@/lib/reader-storage';
import {
  playBookOpenSound,
  playMangaSectionVoice,
  preloadMangaSectionVoice,
  unlockAudio,
} from '@/lib/page-sound';
import Navbar from '@/components/ClassicNavbar';
import BrandLogo from '@/components/BrandLogo';
import RequestBookSection from '@/components/RequestBookSection';
import { RealmTransitionOverlay } from '@/components/RealmTransitionOverlay';

const LibraryScene = dynamic(() => import('@/components/three/LibraryScene'), {
  ssr: false,
});
const HeroMonolith3D = dynamic(() => import('@/components/three/HeroMonolith3D'), {
  ssr: false,
});

interface BookCatalogProps {
  books: Book[];
  categories: { name: string; count: number }[];
}

const INITIAL_BATCH = 12;
const BATCH_INCREMENT = 15;

function getBookCoverFallback(book: Book): string {
  return (
    book.coverUrl ||
    (book.localPath
      ? `/api/cover/${encodeURIComponent(book.id)}`
      : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w320`)
  );
}

interface LuxuryBookCardProps {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  onAbout: (e: React.MouseEvent<HTMLButtonElement>, book: Book) => void;
  onToggleFavorite: (e: React.MouseEvent<HTMLButtonElement>, bookId: string) => void;
  isFavorite: boolean;
  progress?: ReadingProgressEntry;
  compact?: boolean;
  dayMode?: boolean;
  priority?: boolean;
}

function LuxuryBookCard({
  book,
  onOpen,
  onAbout,
  onToggleFavorite,
  isFavorite,
  progress,
  compact = false,
  dayMode = false,
  priority = false,
}: LuxuryBookCardProps) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [shouldLoadImg, setShouldLoadImg] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
  const [imgSrc, setImgSrc] = useState(() => getBookCoverFallback(book));

  const meta = useMemo(() => getBookCardMeta(book), [book]);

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
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadImg]);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: +(-ny * 5.5).toFixed(2),
      ry: +(nx * 6.5).toFixed(2),
    });
  };

  const progressPct =
    progress && progress.numPages > 0
      ? Math.min(100, Math.round((progress.page / progress.numPages) * 100))
      : 0;

  return (
    <Link
      ref={cardRef}
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt(null)}
      style={
        tilt
          ? {
              transform: `perspective(820px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`,
            }
          : undefined
      }
      className={`book-card-perf group relative flex flex-col overflow-hidden rounded-2xl border p-2.5 transition-[transform,border-color,box-shadow] duration-200 active:scale-[0.985] ${
        dayMode
          ? 'border-stone-900/10 bg-white/95 text-stone-900 shadow-[0_10px_28px_rgba(24,20,14,0.08)] hover:border-[#9a6b2f]/50 hover:shadow-[0_18px_40px_rgba(24,20,14,0.14)]'
          : 'border-white/[0.08] bg-[#0c0f18]/92 text-[#f5efe6] shadow-[0_12px_34px_rgba(0,0,0,0.55)] hover:border-[#d4af7a]/45 hover:shadow-[0_20px_48px_rgba(0,0,0,0.75)]'
      } ${compact ? 'w-44 sm:w-52 shrink-0 snap-start' : 'w-full'}`}
    >
      {/* Book Cover Container */}
      <div
        className={`relative aspect-[2/3] w-full overflow-hidden rounded-xl border ${
          dayMode ? 'border-stone-200 bg-stone-100' : 'border-white/[0.08] bg-[#121725]'
        }`}
      >
        {!loaded && (
          <div className="bookish-shimmer absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#d4af7a]/35 bg-black/45 text-[#d4af7a]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="line-clamp-2 font-serif text-[11px] font-medium text-[#e8cb9b]/75">
              {meta.cleanTitle}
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
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] select-none ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Realistic subtle spine & ambient vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/60 via-black/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 opacity-70"
        />

        {/* Top Genre Pill & Action Buttons */}
        <span className="absolute top-2 left-2 max-w-[58%] truncate rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[10px] font-medium text-[#ede2ce] backdrop-blur-md">
          {meta.genre}
        </span>

        <div className="absolute top-2 right-2 flex items-center gap-1">
          <button
            type="button"
            aria-label={isFavorite ? `Remove ${book.title} from favorites` : `Save ${book.title} to favorites`}
            onClick={(e) => onToggleFavorite(e, book.id)}
            title={isFavorite ? 'Saved in Favorites' : 'Save to Favorites'}
            className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
              isFavorite
                ? 'border-rose-400/70 bg-rose-500/85 text-white'
                : 'border-white/20 bg-black/65 text-white/85 hover:border-[#d4af7a] hover:text-[#d4af7a]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            aria-label={`About ${book.title}`}
            onClick={(e) => onAbout(e, book)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white/85 backdrop-blur-md transition hover:border-[#d4af7a] hover:bg-[#d4af7a] hover:text-[#090b10]"
            title="About this volume"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Reading Progress Bar if previously opened */}
        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
            <div
              className="h-full bg-[#d4af7a]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Typography & Curation Details */}
      <div className="mt-2.5 flex flex-1 flex-col justify-between px-1 pb-0.5">
        <div>
          <h3
            className={`line-clamp-2 font-serif text-[14px] sm:text-[15px] font-semibold leading-snug transition-colors ${
              dayMode
                ? 'text-stone-900 group-hover:text-[#8c5e23]'
                : 'text-[#f6efe2] group-hover:text-[#e8cb9b]'
            }`}
          >
            {meta.cleanTitle}
          </h3>
          <p
            className={`mt-1 truncate text-[11px] font-medium ${
              dayMode ? 'text-stone-500' : 'text-slate-400'
            }`}
          >
            {meta.author}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-1 text-[11px]">
            <Star className="h-3 w-3 fill-[#d4af7a] text-[#d4af7a]" />
            <span className={dayMode ? 'font-semibold text-stone-800' : 'font-semibold text-[#f0dec0]'}>
              {meta.rating}
            </span>
            <span className={dayMode ? 'text-stone-400' : 'text-slate-500'}>
              • {book.language.split(' ')[0]}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase transition ${
              dayMode
                ? 'bg-stone-900 text-white group-hover:bg-[#8c5e23]'
                : 'border border-[#d4af7a]/40 bg-[#d4af7a]/15 text-[#e8cb9b] group-hover:bg-[#d4af7a] group-hover:text-[#090b10]'
            }`}
          >
            {progressPct > 0 ? 'Resume' : 'Read'}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function BookCatalog({ books, categories }: BookCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<'All' | 'Hindi' | 'English'>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [readMode, setReadMode] = useState(false);
  const [dayMode, setDayMode] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [aboutBook, setAboutBook] = useState<Book | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [realmOrigin, setRealmOrigin] = useState<{ x: number; y: number } | null>(null);
  const [enteringManga, setEnteringManga] = useState(false);

  const navigatedToMangaRef = useRef(false);
  const fallbackToMangaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const rawFavs = useSyncExternalStore(
    subscribeReaderStorage,
    getFavoritesSnapshot,
    getEmptyArraySnapshot
  );
  const rawProgress = useSyncExternalStore(
    subscribeReaderStorage,
    getProgressSnapshot,
    getEmptyObjectSnapshot
  );

  const favoriteIds = useMemo(() => {
    try {
      const list = JSON.parse(rawFavs) as string[];
      return new Set(Array.isArray(list) ? list : []);
    } catch {
      return new Set<string>();
    }
  }, [rawFavs]);

  const progressMap = useMemo(() => {
    try {
      return JSON.parse(rawProgress) as Record<string, ReadingProgressEntry>;
    } catch {
      return {} as Record<string, ReadingProgressEntry>;
    }
  }, [rawProgress]);

  const recentReadEntry = useMemo(() => {
    const list = Object.values(progressMap).sort((a, b) => b.updatedAt - a.updatedAt);
    return list[0] || null;
  }, [progressMap]);

  // Pre-warm /manga route and PDF worker cleanly after first paint
  useEffect(() => {
    router.prefetch('/manga');
    preloadMangaSectionVoice();
    queueMicrotask(() => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    });
    const pdfTimer = setTimeout(() => {
      import('pdfjs-dist').catch(() => {});
    }, 800);
    const handlePageShow = () => {
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      clearTimeout(pdfTimer);
      window.removeEventListener('pageshow', handlePageShow);
      if (fallbackToMangaTimerRef.current) {
        clearTimeout(fallbackToMangaTimerRef.current);
      }
      navigatedToMangaRef.current = false;
      setEnteringManga(false);
    };
  }, [router]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#request-book') {
      queueMicrotask(() => setRequestModalOpen(true));
    }
  }, []);

  const featuredBooks = useMemo(() => {
    const picks = books.filter((b) =>
      /12 rules|animal farm|earthshastra|arise|rich dad|ramayana|gita|chanakya|ambani|buddha/i.test(
        b.title
      )
    );
    return (picks.length >= 8 ? picks : books).slice(0, 8);
  }, [books]);

  const spotlightBook = featuredBooks[0] || books[0];

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      if (onlyFavorites && !favoriteIds.has(book.id)) return false;
      if (selectedCategory !== 'All' && book.category !== selectedCategory) {
        return false;
      }
      if (languageFilter !== 'All') {
        const lang = book.language.toLowerCase();
        if (languageFilter === 'Hindi' && !lang.includes('hindi')) return false;
        if (languageFilter === 'English' && !lang.includes('english')) return false;
      }
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.fileName.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [books, query, selectedCategory, languageFilter, onlyFavorites, favoriteIds]);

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
      { rootMargin: '220px 0px' }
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

  const handleToggleFavorite = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, bookId: string) => {
      e.preventDefault();
      e.stopPropagation();
      toggleFavoriteBook(bookId);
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
  const aboutMeta = aboutBook ? getBookCardMeta(aboutBook) : null;

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <div
          className={`min-h-screen flex flex-col transition-colors duration-300 ${
            dayMode ? 'text-stone-900' : 'text-[#f5efe6]'
          }`}
        >
          <Suspense fallback={null}>
            <LibraryScene dimmed={readMode} paused={enteringManga} dayMode={dayMode} />
          </Suspense>

          {/* Editorial Volume About Modal */}
          {aboutBook && aboutTheme && aboutMeta && (
            <div
              onClick={() => setAboutBook(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
            >
              <m.div
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}
                style={{ background: aboutTheme.bgGradient }}
                className="w-full max-w-lg rounded-3xl border border-[#d4af7a]/30 p-6 text-[#f5efe6] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getBookCoverFallback(aboutBook)}
                      alt={aboutBook.title}
                      referrerPolicy="no-referrer"
                      className="h-28 w-20 rounded-xl border border-white/15 object-cover shadow-xl"
                    />
                    <div className="min-w-0">
                      <span className="inline-block rounded-full border border-[#d4af7a]/35 bg-[#d4af7a]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#e8cb9b]">
                        {aboutBook.category}
                      </span>
                      <h3 className="mt-2 font-serif text-xl font-bold text-[#f8f3ea]">
                        {aboutMeta.cleanTitle}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">
                        {aboutMeta.author} • ★ {aboutMeta.rating} • {aboutBook.language}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAboutBook(null)}
                    aria-label="Close About"
                    className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-black/45 p-4 text-xs sm:text-sm leading-relaxed text-slate-200/90">
                  <p className="font-semibold text-[#d4af7a] mb-1">Editorial Overview</p>
                  <p>{aboutTheme.aboutSummary}</p>
                  <p className="mt-2 text-xs text-slate-400">{aboutTheme.readingFocusHint}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => handleToggleFavorite(e, aboutBook.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition ${
                      favoriteIds.has(aboutBook.id)
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : 'border-white/20 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${favoriteIds.has(aboutBook.id) ? 'fill-current' : ''}`}
                    />
                    {favoriteIds.has(aboutBook.id) ? 'Saved' : 'Save'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAboutBook(null)}
                      className="rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      Close
                    </button>
                    <Link
                      href={`/books/${aboutBook.slug}`}
                      onClick={(e) => handleOpenBook(e, aboutBook)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af7a] px-5 py-2 text-xs font-bold text-[#090b10] shadow-lg transition hover:bg-[#e7c796]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Read Volume
                    </Link>
                  </div>
                </div>
              </m.div>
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

          <RequestBookSection
            isOpen={requestModalOpen}
            onClose={() => setRequestModalOpen(false)}
            dayMode={dayMode}
          />

          {!enteringManga && (
            <main className="relative z-10 flex-1 overflow-x-clip">
              {/* Hero Editorial Section */}
              <section
                id="search-books"
                className="mx-auto max-w-7xl px-3 pt-5 pb-7 sm:px-6 sm:pt-9 lg:px-8"
              >
                <m.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className={`grid gap-6 rounded-3xl border p-5 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-xl transition-colors duration-300 lg:grid-cols-12 lg:items-center ${
                    dayMode
                      ? 'border-stone-900/10 bg-white/88 text-stone-900 shadow-[0_20px_60px_rgba(20,16,10,0.08)]'
                      : 'border-white/[0.09] bg-[#0a0d16]/82 text-[#f5efe6] shadow-[0_24px_80px_rgba(0,0,0,0.72)]'
                  }`}
                >
                  {/* Left Editorial Typography & Search Column */}
                  <div className="lg:col-span-7 flex flex-col items-start text-left">
                    <div
                      className={`mb-3.5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-[0.18em] uppercase ${
                        dayMode
                          ? 'border-[#9a6b2f]/25 bg-[#faf4e8] text-[#7c5318]'
                          : 'border-[#d4af7a]/35 bg-[#d4af7a]/10 text-[#e8cb9b]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#d4af7a]" />
                      BHIKMANGA Curated Archive • {books.length} Books
                    </div>

                    <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
                      Luxury Digital Reading,{' '}
                      <span className={dayMode ? 'text-[#8c5e23]' : 'text-[#d4af7a]'}>
                        Refined.
                      </span>
                    </h1>

                    <p
                      className={`mt-3 max-w-xl text-xs leading-relaxed sm:text-[15px] ${
                        dayMode ? 'text-stone-600' : 'text-slate-300/85'
                      }`}
                    >
                      Explore {categories.length} curated shelves spanning Hindi classics, philosophy,
                      finance, and modern wisdom—or cross seamlessly into the dedicated Manga Sanctuary.
                    </p>

                    {/* Minimalist Search Input with Instant Suggestions */}
                    <div className="relative mt-6 w-full max-w-xl">
                      <div className="relative flex items-center">
                        <Search className="pointer-events-none absolute left-4 h-4 w-4 sm:h-5 sm:w-5 text-[#d4af7a]" />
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
                          placeholder="Search by book title, author, or category..."
                          aria-label="Search books"
                          className={`w-full rounded-2xl border py-3.5 pr-11 pl-11 sm:pl-12 text-sm shadow-inner transition focus:border-[#d4af7a] focus:outline-none focus:ring-2 focus:ring-[#d4af7a]/20 ${
                            dayMode
                              ? 'border-stone-300 bg-[#fcfaf6] text-stone-900 placeholder:text-stone-400'
                              : 'border-white/[0.12] bg-[#06080e]/90 text-[#f5efe6] placeholder:text-slate-500'
                          }`}
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Clear search"
                            className="absolute right-3 rounded-full p-1.5 text-[#d4af7a] hover:bg-[#d4af7a]/15"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {showSuggestions && quickSuggestions.length > 0 && (
                        <div
                          className={`absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border shadow-2xl ${
                            dayMode
                              ? 'border-stone-200 bg-white text-stone-900'
                              : 'border-white/[0.12] bg-[#0c0f19]/98 text-[#f5efe6]'
                          }`}
                        >
                          <div className="border-b border-white/[0.08] px-4 py-2 text-[11px] font-semibold tracking-wider text-[#d4af7a] uppercase">
                            Matches ({filteredBooks.length})
                          </div>
                          <ul className="divide-y divide-white/[0.06]">
                            {quickSuggestions.map((item) => (
                              <li key={item.id}>
                                <Link
                                  href={`/books/${item.slug}`}
                                  onClick={(e) => handleOpenBook(e, item)}
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[#d4af7a]/10"
                                >
                                  <span className="truncate font-serif font-medium">
                                    {item.title}
                                  </span>
                                  <span className="shrink-0 text-[11px] text-[#d4af7a]">
                                    {item.category} →
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Capability Badges */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
                      {[
                        { icon: BookOpen, label: 'RTL Page Reader' },
                        { icon: Volume2, label: 'Voice & TTS' },
                        { icon: Music, label: 'Ambient Audio' },
                        { icon: Eye, label: 'Focus Zoom' },
                        { icon: Lock, label: 'Protected View' },
                      ].map(({ icon: Icon, label }) => (
                        <span
                          key={label}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                            dayMode
                              ? 'border-stone-200 bg-stone-50 text-stone-700'
                              : 'border-white/[0.08] bg-white/[0.03] text-slate-300'
                          }`}
                        >
                          <Icon className="h-3 w-3 text-[#d4af7a]" />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Right Spotlight Showcase + Interactive Three.js 3D Pedestal */}
                  <div
                    className={`lg:col-span-5 rounded-2xl border p-4 sm:p-5 ${
                      dayMode
                        ? 'border-stone-200 bg-[#faf7f1]'
                        : 'border-white/[0.08] bg-[#070910]/85'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#d4af7a]">
                        Editor&apos;s Spotlight
                      </span>
                      <span className="text-[11px] text-slate-400">3D Edition Preview</span>
                    </div>

                    {/* Interactive Three.js 3D Book Pedestal + Featured Action */}
                    {spotlightBook && (
                      <div
                        className={`mb-4 flex flex-col sm:flex-row items-center gap-4 rounded-2xl border p-3 ${
                          dayMode
                            ? 'border-stone-200 bg-white'
                            : 'border-white/[0.07] bg-white/[0.025]'
                        }`}
                      >
                        <div className="shrink-0">
                          <Suspense fallback={<div className="h-[190px] w-[155px] sm:h-[220px] sm:w-[180px]" />}>
                            <HeroMonolith3D
                              coverUrl={getBookCoverFallback(spotlightBook)}
                              dayMode={dayMode}
                            />
                          </Suspense>
                        </div>
                        <div className="min-w-0 flex-1 text-center sm:text-left">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#d4af7a]">
                            Featured Classic
                          </span>
                          <h2 className="mt-1 line-clamp-2 font-serif text-lg font-bold leading-snug">
                            {getBookCardMeta(spotlightBook).cleanTitle}
                          </h2>
                          <p className="mt-1 text-xs text-slate-400">
                            {getBookCardMeta(spotlightBook).author}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <Link
                              href={`/books/${spotlightBook.slug}`}
                              onClick={(e) => handleOpenBook(e, spotlightBook)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#d4af7a] px-4 py-1.5 text-xs font-bold text-[#090b10] shadow hover:bg-[#e7c796] transition"
                            >
                              Read Now <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Quick Trending Picks */}
                    <div className="space-y-2">
                      {featuredBooks.slice(1, 3).map((spot) => {
                        const spotMeta = getBookCardMeta(spot);
                        return (
                          <Link
                            key={`spot-${spot.id}`}
                            href={`/books/${spot.slug}`}
                            onClick={(e) => handleOpenBook(e, spot)}
                            className={`group flex items-center gap-3 rounded-xl border p-2 transition hover:-translate-y-0.5 ${
                              dayMode
                                ? 'border-stone-200 bg-white hover:border-[#9a6b2f]/60'
                                : 'border-white/[0.07] bg-white/[0.02] hover:border-[#d4af7a]/45'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={getBookCoverFallback(spot)}
                              alt={spot.title}
                              referrerPolicy="no-referrer"
                              className="h-12 w-9 shrink-0 rounded-md object-cover shadow"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-serif text-sm font-semibold group-hover:text-[#d4af7a] transition">
                                {spotMeta.cleanTitle}
                              </p>
                              <p className="truncate text-[11px] text-slate-400">
                                {spotMeta.author} • ★ {spotMeta.rating}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#d4af7a]/80 transition group-hover:translate-x-0.5" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </m.div>
              </section>

              {/* Continue Reading Banner (if user has preserved reading progress) */}
              {recentReadEntry && !query.trim() && (
                <section className="mx-auto max-w-7xl px-3 pb-6 sm:px-6 lg:px-8">
                  <Link
                    href={`/books/${recentReadEntry.slug}`}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition ${
                      dayMode
                        ? 'border-[#9a6b2f]/25 bg-white/95 hover:border-[#9a6b2f]'
                        : 'border-[#d4af7a]/30 bg-[#0d111c]/90 hover:border-[#d4af7a]/65'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d4af7a]/15 text-[#d4af7a]">
                        <Clock className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af7a]">
                          Continue Reading
                        </p>
                        <p className="truncate font-serif text-sm sm:text-base font-semibold">
                          {recentReadEntry.title}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">
                        Page {recentReadEntry.page}
                        {recentReadEntry.numPages > 0 ? ` of ${recentReadEntry.numPages}` : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#d4af7a] px-3.5 py-1.5 text-xs font-bold text-[#090b10]">
                        Resume <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </section>
              )}

              {/* Featured Trending Collection Horizontal Shelf */}
              {selectedCategory === 'All' && !onlyFavorites && !query.trim() && (
                <section className="mx-auto max-w-7xl px-3 pb-9 sm:px-6 lg:px-8">
                  <div className="mb-4 flex items-end justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#d4af7a]">
                        Featured Collection
                      </span>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold">
                        Essential Reading List
                      </h2>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-400">
                      Swipe collection <ChevronRight className="h-3.5 w-3.5 text-[#d4af7a]" />
                    </span>
                  </div>

                  <div className="bookish-no-scrollbar flex snap-x snap-mandatory gap-3.5 sm:gap-5 overflow-x-auto pb-2">
                    {featuredBooks.map((book, idx) => (
                      <LuxuryBookCard
                        key={`feat-${book.id}`}
                        book={book}
                        onOpen={handleOpenBook}
                        onAbout={handleAboutBook}
                        onToggleFavorite={handleToggleFavorite}
                        isFavorite={favoriteIds.has(book.id)}
                        progress={progressMap[book.id]}
                        compact
                        dayMode={dayMode}
                        priority={idx < 4}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Category Filter Strip + Language & Saved Controls */}
              <section className="mx-auto max-w-7xl px-3 pb-5 sm:px-6 lg:px-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="bookish-no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyFavorites(false);
                        setSelectedCategory('All');
                        setVisibleCount(INITIAL_BATCH);
                      }}
                      className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                        !onlyFavorites && selectedCategory === 'All'
                          ? 'border-[#d4af7a] bg-[#d4af7a] text-[#090b10] shadow-md'
                          : dayMode
                            ? 'border-stone-300 bg-white text-stone-700 hover:border-[#9a6b2f]'
                            : 'border-white/[0.1] bg-[#0c0f18]/85 text-slate-200 hover:border-[#d4af7a]/45'
                      }`}
                    >
                      All ({books.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOnlyFavorites((v) => !v);
                        setVisibleCount(INITIAL_BATCH);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        onlyFavorites
                          ? 'border-rose-400 bg-rose-500 text-white shadow-md'
                          : dayMode
                            ? 'border-stone-300 bg-white text-stone-700 hover:border-rose-400'
                            : 'border-white/[0.1] bg-[#0c0f18]/85 text-slate-200 hover:border-rose-400/50'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      Saved ({favoriteIds.size})
                    </button>

                    {categories.map((cat) => (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => {
                          setOnlyFavorites(false);
                          setSelectedCategory(cat.name);
                          setVisibleCount(INITIAL_BATCH);
                        }}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                          !onlyFavorites && selectedCategory === cat.name
                            ? 'border-[#d4af7a] bg-[#d4af7a] text-[#090b10] shadow-md'
                            : dayMode
                              ? 'border-stone-300 bg-white text-stone-700 hover:border-[#9a6b2f]'
                              : 'border-white/[0.1] bg-[#0c0f18]/85 text-slate-200 hover:border-[#d4af7a]/45'
                        }`}
                      >
                        {cat.name} ({cat.count})
                      </button>
                    ))}
                  </div>

                  {/* Language Filter Segment */}
                  <div
                    className={`inline-flex self-start shrink-0 items-center rounded-full border p-0.5 text-[11px] ${
                      dayMode
                        ? 'border-stone-300 bg-white'
                        : 'border-white/[0.1] bg-[#0b0e17]/90'
                    }`}
                  >
                    {(['All', 'Hindi', 'English'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setLanguageFilter(lang);
                          setVisibleCount(INITIAL_BATCH);
                        }}
                        className={`rounded-full px-3 py-1 font-semibold transition ${
                          languageFilter === lang
                            ? 'bg-[#d4af7a] text-[#090b10]'
                            : dayMode
                              ? 'text-stone-600 hover:text-stone-900'
                              : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Main Responsive Book Grid */}
              <section className="mx-auto max-w-7xl px-3 pb-16 sm:px-6 lg:px-8">
                <div
                  className={`mb-4 flex flex-wrap items-center justify-between gap-2 text-xs ${
                    dayMode ? 'text-stone-600 font-medium' : 'text-slate-400'
                  }`}
                >
                  <span>
                    Showing <strong className={dayMode ? 'text-stone-900' : 'text-[#f5efe6]'}>{displayedBooks.length}</strong> of{' '}
                    <strong className={dayMode ? 'text-stone-900' : 'text-[#f5efe6]'}>{filteredBooks.length}</strong> volumes
                    {selectedCategory !== 'All' ? ` • ${selectedCategory}` : ''}
                    {onlyFavorites ? ' • Saved Favorites' : ''}
                  </span>
                  {displayedBooks.length < filteredBooks.length && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(filteredBooks.length)}
                      className={`rounded-full border px-3.5 py-1 text-[11px] font-semibold transition ${
                        dayMode
                          ? 'border-stone-300 bg-white text-stone-800 hover:border-[#9a6b2f]'
                          : 'border-[#d4af7a]/35 bg-[#d4af7a]/10 text-[#e8cb9b] hover:bg-[#d4af7a]/20'
                      }`}
                    >
                      View All {filteredBooks.length}
                    </button>
                  )}
                </div>

                {filteredBooks.length === 0 ? (
                  <div
                    className={`rounded-3xl border p-10 text-center ${
                      dayMode
                        ? 'border-stone-200 bg-white text-stone-900'
                        : 'border-white/[0.08] bg-[#0b0e17]/90 text-[#f5efe6]'
                    }`}
                  >
                    <p className="font-serif text-2xl font-bold">
                      {onlyFavorites ? 'No saved favorites yet' : 'No matching volumes found'}
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-slate-400">
                      {onlyFavorites
                        ? 'Tap the heart icon on any book cover to save it to your reading list.'
                        : 'Try clearing your filters or request this title directly for addition.'}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setSelectedCategory('All');
                          setLanguageFilter('All');
                          setOnlyFavorites(false);
                        }}
                        className="rounded-full border border-[#d4af7a]/40 px-5 py-2 text-xs font-semibold text-[#d4af7a] hover:bg-[#d4af7a]/15"
                      >
                        Reset Filters
                      </button>
                      <button
                        type="button"
                        onClick={() => setRequestModalOpen(true)}
                        className="rounded-full bg-[#d4af7a] px-5 py-2 text-xs font-bold text-[#090b10] hover:bg-[#e7c796]"
                      >
                        Request Book
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
                      {displayedBooks.map((book, idx) => (
                        <LuxuryBookCard
                          key={book.id}
                          book={book}
                          onOpen={handleOpenBook}
                          onAbout={handleAboutBook}
                          onToggleFavorite={handleToggleFavorite}
                          isFavorite={favoriteIds.has(book.id)}
                          progress={progressMap[book.id]}
                          dayMode={dayMode}
                          priority={idx < 6}
                        />
                      ))}
                    </div>

                    {displayedBooks.length < filteredBooks.length && (
                      <div
                        ref={loadMoreRef}
                        className="mt-10 flex flex-col items-center justify-center gap-3 py-4"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleCount((c) =>
                              Math.min(filteredBooks.length, c + BATCH_INCREMENT)
                            )
                          }
                          className={`rounded-full border px-6 py-2.5 text-xs font-semibold transition ${
                            dayMode
                              ? 'border-stone-300 bg-white text-stone-900 hover:border-[#9a6b2f]'
                              : 'border-[#d4af7a]/35 bg-[#0c0f18]/92 text-[#e8cb9b] hover:bg-[#d4af7a]/15'
                          }`}
                        >
                          Load More Volumes ({filteredBooks.length - displayedBooks.length} remaining)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            </main>
          )}

          {/* Luxury Editorial Footer */}
          <footer
            className={`relative z-10 border-t px-4 py-10 sm:px-6 lg:px-8 ${
              dayMode
                ? 'border-stone-200 bg-[#f1ece2]/95 text-stone-600'
                : 'border-white/[0.08] bg-[#05060a]/95 text-slate-400'
            }`}
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <BrandLogo
                  variant={dayMode ? 'light' : 'default'}
                  size="sm"
                  subtitle="Luxury Editorial Book & Manga Sanctuary"
                />
                <p className="max-w-md text-xs leading-relaxed">
                  Curated Hindi &amp; English literature alongside right-to-left manga with Focus Zoom,
                  Voice Commands, and continuous ambient audio.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                <Link href="/manga" className="hover:text-[#d4af7a] transition">
                  Manga Sanctuary
                </Link>
                {categories.slice(0, 3).map((c) => (
                  <Link
                    key={c.name}
                    href={`/category/${getCategorySlug(c.name)}`}
                    className="hover:text-[#d4af7a] transition"
                  >
                    {c.name}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(true)}
                  className="text-[#d4af7a] hover:underline"
                >
                  Request a Volume
                </button>
              </div>
            </div>

            <div className="mx-auto mt-6 max-w-7xl border-t border-white/[0.06] pt-4 text-center sm:text-left text-[11px] text-slate-500">
              © 2026 BHIKMANGA Digital Library. All rights reserved.
            </div>
          </footer>
        </div>
      </LazyMotion>
    </MotionConfig>
  );
}
