'use client';

import {
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  ChevronRight,
  Flame,
  Info,
  LayoutGrid,
  Rows3,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Book } from '@/lib/books';
import { getBookSeoProfile } from '@/lib/book-seo';
import { warmMangaBook } from '@/lib/manga-preload';
import { playBookOpenSound, unlockAudio } from '@/lib/page-sound';
import Navbar from '@/components/Navbar';
import BrandLogo from '@/components/BrandLogo';
import RequestBookSection from '@/components/RequestBookSection';
import { RealmTransitionOverlay } from '@/components/RealmTransitionOverlay';

const CursedMangaScene = dynamic(
  () => import('@/components/three/CursedMangaScene').then((m) => m.CursedMangaScene),
  { ssr: false }
);

interface MangaCatalogProps {
  books: Book[];
}

function MangaCard({
  book,
  onOpen,
  onAbout,
  onWarm,
  shelf = false,
}: {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  onAbout: (e: React.MouseEvent<HTMLButtonElement>, book: Book) => void;
  onWarm: (book: Book) => void;
  shelf?: boolean;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(
    book.coverUrl ||
      (book.localPath
        ? `/api/cover/${encodeURIComponent(book.id)}`
        : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w400`)
  );

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) {
      queueMicrotask(() => setLoaded(true));
    } else if (!imgSrc.startsWith('/api/cover/')) {
      queueMicrotask(() => setImgSrc(`/api/cover/${encodeURIComponent(book.id)}`));
    } else {
      queueMicrotask(() => setLoaded(true));
    }
  }, [book.id, imgSrc]);

  const volMatch = book.title.match(/volume\s+(\d+)/i);
  const chMatch = book.title.match(/chapter\s+(\d+)/i);
  const badgeText = volMatch
    ? `VOL. ${volMatch[1]}`
    : chMatch
      ? `CH. ${chMatch[1].padStart(3, '0')}`
      : 'MANGA';

  const isSpy = /spy\s*x\s*family/i.test(book.title);

  return (
    <Link
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      onPointerEnter={() => onWarm(book)}
      onFocus={() => onWarm(book)}
      onTouchStart={() => onWarm(book)}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-[#0c0519]/92 shadow-[0_14px_38px_rgba(30,27,75,0.65)] transition duration-200 hover:-translate-y-1 ${
        isSpy
          ? 'border-emerald-400/35 hover:border-rose-400/75 hover:shadow-[0_0_28px_rgba(244,63,94,0.45)]'
          : 'border-indigo-500/35 hover:border-blue-400/75 hover:shadow-[0_0_28px_rgba(99,102,241,0.55)]'
      } ${shelf ? 'w-40 sm:w-48 shrink-0' : 'w-full'}`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#120726]">
        {!loaded && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-indigo-950 via-[#15092b] to-black" />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={imgSrc}
          alt={book.title}
          loading="eager"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (!imgSrc.startsWith('/api/cover/')) {
              setImgSrc(`/api/cover/${encodeURIComponent(book.id)}`);
            } else {
              setLoaded(true);
            }
          }}
          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070211] via-transparent to-indigo-950/35" />

        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black tracking-[0.18em] shadow-lg ${
            isSpy
              ? 'border-emerald-300/60 bg-[#052319]/90 text-emerald-200'
              : 'border-indigo-400/50 bg-[#0b041c]/85 text-indigo-200'
          }`}
        >
          <Flame className={`h-3 w-3 ${isSpy ? 'text-rose-400' : 'text-blue-400'}`} />
          {badgeText}
        </span>

        <button
          type="button"
          onClick={(e) => onAbout(e, book)}
          aria-label={`About ${book.title}`}
          className="absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full border border-indigo-300/35 bg-black/75 text-indigo-100 transition hover:border-blue-400 hover:bg-indigo-700"
        >
          <Info className="h-3.5 w-3.5" />
        </button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white opacity-0 transition group-hover:opacity-100 ${
              isSpy ? 'bg-rose-600/85' : 'bg-indigo-600/85'
            }`}
          >
            <BookOpen className="h-3 w-3" /> Read RTL
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <h3 className="line-clamp-2 font-serif text-sm font-bold leading-snug text-indigo-50 group-hover:text-blue-300 transition">
          {book.title}
        </h3>
        <div className="mt-2 flex items-center justify-between text-[11px] text-indigo-300/75">
          <span>{isSpy ? 'Full Color' : 'Black & White'}</span>
          <span className={`font-semibold ${isSpy ? 'text-emerald-300' : 'text-purple-300'}`}>
            {isSpy ? 'Spy x Family' : 'Jujutsu Kaisen'}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function MangaCatalog({ books }: MangaCatalogProps) {
  const router = useRouter();
  const [aboutBook, setAboutBook] = useState<Book | null>(null);
  const [selectedSeries, setSelectedSeries] = useState<
    'All' | 'Spy x Family' | 'Jujutsu Kaisen'
  >('All');
  const [viewMode, setViewMode] = useState<'shelves' | 'grid'>('shelves');
  const [mangaQuery, setMangaQuery] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [returningToNormal, setReturningToNormal] = useState(false);
  const [realmOrigin, setRealmOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const navigatedRef = useRef(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warmedIdsRef = useRef<Set<string>>(new Set());

  const warmMangaStream = useCallback(
    (book: Book) => {
      if (warmedIdsRef.current.has(book.id)) return;
      warmedIdsRef.current.add(book.id);
      router.prefetch(`/books/${book.slug}`);
      warmMangaBook(book.id, book.localSize);
    },
    [router]
  );

  useEffect(() => {
    queueMicrotask(() => {
      navigatedRef.current = false;
      setReturningToNormal(false);
    });
    const warmTimer = setTimeout(() => {
      import('pdfjs-dist').catch(() => {});
      const firstSpy = books.find((b) => /spy\s*x\s*family/i.test(b.title));
      const firstJjk = books.find((b) => /jujutsu\s*kaisen/i.test(b.title));
      if (firstSpy) warmMangaStream(firstSpy);
      if (firstJjk) {
        setTimeout(() => warmMangaStream(firstJjk), 250);
      }
    }, 300);
    const prefetchTimer = setTimeout(() => {
      router.prefetch('/');
    }, 2600);
    const handlePageShow = () => {
      navigatedRef.current = false;
      setReturningToNormal(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      clearTimeout(warmTimer);
      clearTimeout(prefetchTimer);
      window.removeEventListener('pageshow', handlePageShow);
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      navigatedRef.current = false;
      setReturningToNormal(false);
    };
  }, [books, router, warmMangaStream]);

  const handleOpenManga = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      unlockAudio();
      playBookOpenSound();
      setAboutBook(null);
      router.push(`/books/${book.slug}`);
    },
    [router]
  );

  const handleAboutManga = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, book: Book) => {
      e.preventDefault();
      e.stopPropagation();
      setAboutBook(book);
    },
    []
  );

  const handleSwitchToNormal = useCallback(
    (origin: { x: number; y: number }) => {
      if (returningToNormal) return;
      unlockAudio();
      router.prefetch('/');
      try {
        sessionStorage.setItem('bookish_skip_cyber_intro', '1');
      } catch {}
      setAboutBook(null);
      setRealmOrigin(origin);
      setReturningToNormal(true);
    },
    [returningToNormal, router]
  );

  const handleReturnToNormalComplete = useCallback(() => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    try {
      sessionStorage.setItem('bookish_skip_cyber_intro', '1');
    } catch {}
    startTransition(() => {
      router.push('/');
    });
    fallbackTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.location.assign('/');
      }
    }, 900);
  }, [router]);

  const spyBooks = useMemo(
    () => books.filter((b) => /spy\s*x\s*family/i.test(b.title)),
    [books]
  );
  const jjkBooks = useMemo(
    () => books.filter((b) => /jujutsu\s*kaisen/i.test(b.title)),
    [books]
  );

  const filteredBooks = useMemo(() => {
    const q = mangaQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (selectedSeries === 'Spy x Family' && !/spy\s*x\s*family/i.test(book.title)) {
        return false;
      }
      if (selectedSeries === 'Jujutsu Kaisen' && !/jujutsu\s*kaisen/i.test(book.title)) {
        return false;
      }
      if (!q) return true;
      return book.title.toLowerCase().includes(q) || book.fileName.toLowerCase().includes(q);
    });
  }, [books, selectedSeries, mangaQuery]);

  const showDualShelves =
    selectedSeries === 'All' && viewMode === 'shelves' && !mangaQuery.trim();

  const aboutSeo = aboutBook ? getBookSeoProfile(aboutBook) : null;

  return (
    <div className="relative min-h-screen flex flex-col bg-[#05020b] text-indigo-50">
      <Suspense fallback={null}>
        <CursedMangaScene paused={returningToNormal} />
      </Suspense>

      {aboutBook && aboutSeo && (
        <div
          onClick={() => setAboutBook(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-indigo-400/35 bg-gradient-to-br from-[#120726] via-[#090315] to-[#1a051d] p-6 text-indigo-50 shadow-[0_0_50px_rgba(99,102,241,0.45)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={aboutBook.coverUrl || `/api/cover/${encodeURIComponent(aboutBook.id)}`}
                  alt={aboutBook.title}
                  className="h-28 w-20 rounded-xl border border-indigo-400/30 object-cover shadow-lg"
                />
                <div>
                  <span className="inline-block rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                    Anime &amp; Manga
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold text-white">
                    {aboutBook.title}
                  </h3>
                  <p className="mt-1 text-xs text-indigo-300/80">
                    Right-to-Left Manga Reader
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAboutBook(null)}
                aria-label="Close About"
                className="rounded-full p-1.5 text-indigo-200/75 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-indigo-400/20 bg-black/45 p-4 text-xs sm:text-sm leading-relaxed text-indigo-100/85">
              <p className="font-semibold text-blue-300 mb-1">About This Volume</p>
              <p>{aboutSeo.summary}</p>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setAboutBook(null)}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-indigo-100 hover:bg-white/10"
              >
                Close
              </button>
              <Link
                href={`/books/${aboutBook.slug}`}
                onClick={(e) => handleOpenManga(e, aboutBook)}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 px-5 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Unseal Manga
              </Link>
            </div>
          </div>
        </div>
      )}

      <Navbar
        totalBooks={books.length}
        isMangaRealm
        onOpenRequestModal={() => setRequestModalOpen(true)}
        onSwitchRealm={handleSwitchToNormal}
      />

      {returningToNormal && (
        <RealmTransitionOverlay
          mode="to-normal"
          origin={realmOrigin}
          onComplete={handleReturnToNormalComplete}
        />
      )}

      <RequestBookSection
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
      />

      {!returningToNormal && (
        <main className="relative z-10 flex-1 overflow-x-clip">
          {/* Split Manga Spotlight Hero + Dual Series Deck */}
          <section className="mx-auto max-w-7xl px-3 pt-5 pb-6 sm:px-6 lg:px-8">
            <div className="grid gap-5 rounded-3xl border border-indigo-400/30 bg-[#0a0417]/86 p-5 shadow-[0_0_60px_rgba(79,70,229,0.3)] backdrop-blur-md sm:p-7 lg:grid-cols-12 lg:items-center">
              {/* Left Command & Filter Column */}
              <div className="lg:col-span-7 flex flex-col items-start text-left">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-indigo-950/75 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-blue-200">
                  <Sparkles className="h-3.5 w-3.5 text-purple-300" />
                  Cursed Domain • {books.length} Manga Releases
                </div>

                <h1 className="font-serif text-3xl font-black tracking-tight text-white drop-shadow-[0_0_24px_rgba(99,102,241,0.65)] sm:text-5xl">
                  MANGA SECTION
                </h1>

                <p className="mt-2 max-w-xl text-xs leading-relaxed text-indigo-200/85 sm:text-sm">
                  Switch cleanly between full-color Spy x Family missions and
                  Jujutsu Kaisen battles—each opening with its Page 1 artwork
                  and right-to-left manga flow.
                </p>

                {/* Manga Quick Search */}
                <div className="relative mt-4 w-full max-w-md">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-indigo-300" />
                  <input
                    type="search"
                    value={mangaQuery}
                    onChange={(e) => setMangaQuery(e.target.value)}
                    placeholder="Filter by chapter or volume (e.g. Chapter 5, Vol 4)..."
                    aria-label="Filter manga"
                    className="w-full rounded-xl border border-indigo-400/30 bg-black/55 py-2.5 pr-9 pl-10 text-xs sm:text-sm text-white placeholder:text-indigo-300/50 focus:border-blue-400 focus:outline-none"
                  />
                  {mangaQuery && (
                    <button
                      type="button"
                      onClick={() => setMangaQuery('')}
                      aria-label="Clear manga filter"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-indigo-300 hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Series Filter & Shelves/Grid Layout Toggle */}
                <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {([
                      { id: 'All', label: `All Series (${books.length})` },
                      { id: 'Spy x Family', label: `Spy x Family (${spyBooks.length})` },
                      { id: 'Jujutsu Kaisen', label: `Jujutsu Kaisen (${jjkBooks.length})` },
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedSeries(tab.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          selectedSeries === tab.id
                            ? 'border-blue-300 bg-indigo-500 text-white shadow-[0_0_16px_rgba(99,102,241,0.7)]'
                            : 'border-indigo-400/30 bg-[#0d051f]/80 text-indigo-200 hover:border-blue-400/60'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {selectedSeries === 'All' && !mangaQuery.trim() && (
                    <div className="inline-flex items-center rounded-full border border-indigo-400/30 bg-black/45 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setViewMode('shelves')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                          viewMode === 'shelves'
                            ? 'bg-indigo-500 text-white'
                            : 'text-indigo-200/80 hover:text-white'
                        }`}
                      >
                        <Rows3 className="h-3 w-3" /> Shelves
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                          viewMode === 'grid'
                            ? 'bg-indigo-500 text-white'
                            : 'text-indigo-200/80 hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="h-3 w-3" /> Grid
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Dual Series Feature Showcase */}
              <div className="lg:col-span-5 grid gap-3">
                {spyBooks[0] && (
                  <Link
                    href={`/books/${spyBooks[0].slug}`}
                    onClick={(e) => handleOpenManga(e, spyBooks[0])}
                    onPointerEnter={() => warmMangaStream(spyBooks[0])}
                    onTouchStart={() => warmMangaStream(spyBooks[0])}
                    className="group flex items-center gap-3.5 rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-[#071f18]/90 via-[#0d1024]/90 to-[#1e0a1a]/90 p-3 shadow-lg transition hover:-translate-y-0.5 hover:border-rose-400/70"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={spyBooks[0].coverUrl || `/api/cover/${encodeURIComponent(spyBooks[0].id)}`}
                      alt={spyBooks[0].title}
                      className="h-20 w-14 shrink-0 rounded-lg border border-emerald-300/30 object-cover shadow"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-rose-200 uppercase">
                        Featured • Full Color
                      </span>
                      <p className="mt-1 truncate font-serif text-sm font-bold text-white group-hover:text-emerald-200 transition">
                        Spy x Family (Ch. 1–10)
                      </p>
                      <p className="truncate text-[11px] text-emerald-200/75">
                        Start Chapter 1 in Full Color →
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-emerald-300 transition group-hover:translate-x-0.5" />
                  </Link>
                )}

                {jjkBooks[0] && (
                  <Link
                    href={`/books/${jjkBooks[0].slug}`}
                    onClick={(e) => handleOpenManga(e, jjkBooks[0])}
                    onPointerEnter={() => warmMangaStream(jjkBooks[0])}
                    onTouchStart={() => warmMangaStream(jjkBooks[0])}
                    className="group flex items-center gap-3.5 rounded-2xl border border-indigo-400/35 bg-gradient-to-r from-[#120729]/90 via-[#0d0822]/90 to-[#1f081e]/90 p-3 shadow-lg transition hover:-translate-y-0.5 hover:border-blue-400/70"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        jjkBooks[0].coverUrl ||
                        `https://lh3.googleusercontent.com/d/${encodeURIComponent(jjkBooks[0].id)}=w240`
                      }
                      alt={jjkBooks[0].title}
                      referrerPolicy="no-referrer"
                      className="h-20 w-14 shrink-0 rounded-lg border border-indigo-300/30 object-cover shadow"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-indigo-500/25 px-2 py-0.5 text-[10px] font-bold tracking-wider text-indigo-200 uppercase">
                        Cursed Arc • Vol. 1–10
                      </span>
                      <p className="mt-1 truncate font-serif text-sm font-bold text-white group-hover:text-blue-200 transition">
                        Jujutsu Kaisen (Vol. 1–10)
                      </p>
                      <p className="truncate text-[11px] text-indigo-200/75">
                        Unseal Volume 1 Now →
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-blue-300 transition group-hover:translate-x-0.5" />
                  </Link>
                )}
              </div>
            </div>
          </section>

          {showDualShelves ? (
            <div className="mx-auto max-w-7xl space-y-10 px-3 pb-16 sm:px-6 lg:px-8">
              {/* Series Shelf 1: Spy x Family */}
              {spyBooks.length > 0 && (
                <section aria-label="Spy x Family Full Color Shelf">
                  <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-200 uppercase mb-1">
                        Full Color Series • Operation Strix
                      </span>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Spy x Family — Chapters 1 to {spyBooks.length}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSeries('Spy x Family')}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/70 transition"
                    >
                      View Grid ({spyBooks.length}) <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="bookish-no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto pb-2">
                    {spyBooks.map((book) => (
                      <MangaCard
                        key={book.id}
                        book={book}
                        onOpen={handleOpenManga}
                        onAbout={handleAboutManga}
                        onWarm={warmMangaStream}
                        shelf
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Series Shelf 2: Jujutsu Kaisen */}
              {jjkBooks.length > 0 && (
                <section aria-label="Jujutsu Kaisen Shelf">
                  <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-indigo-200 uppercase mb-1">
                        Cursed Energy Arc • Manga Volumes
                      </span>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Jujutsu Kaisen (JJK) — Volumes 1 to {jjkBooks.length}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSeries('Jujutsu Kaisen')}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-400/35 bg-indigo-950/60 px-3 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-900/70 transition"
                    >
                      View Grid ({jjkBooks.length}) <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="bookish-no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto pb-2">
                    {jjkBooks.map((book) => (
                      <MangaCard
                        key={book.id}
                        book={book}
                        onOpen={handleOpenManga}
                        onAbout={handleAboutManga}
                        onWarm={warmMangaStream}
                        shelf
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <section
              aria-label="Anime Manga Collection"
              className="mx-auto max-w-7xl px-3 pb-14 sm:px-6 lg:px-8"
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                    {selectedSeries === 'All'
                      ? 'Spy x Family & Jujutsu Kaisen — Complete Archive'
                      : selectedSeries === 'Spy x Family'
                        ? 'Spy x Family (Full Color • Chapters 1–10)'
                        : 'Jujutsu Kaisen — Complete Volumes (1–10)'}
                  </h2>
                  <p className="text-xs text-indigo-300/80">
                    Click any volume or chapter to unleash it in the cursed domain reader
                  </p>
                </div>
                <span className="rounded-full border border-indigo-400/30 bg-indigo-950/70 px-3 py-1 text-xs font-semibold text-indigo-200">
                  {filteredBooks.length} Manga Titles
                </span>
              </div>

              {filteredBooks.length === 0 ? (
                <div className="rounded-2xl border border-indigo-400/25 bg-[#0b041c]/85 p-10 text-center">
                  <p className="font-serif text-xl font-bold text-white">
                    No matching chapters or volumes found
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMangaQuery('');
                      setSelectedSeries('All');
                    }}
                    className="mt-4 rounded-full bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
                  >
                    Show All Manga
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
                  {filteredBooks.map((book) => (
                    <MangaCard
                      key={book.id}
                      book={book}
                      onOpen={handleOpenManga}
                      onAbout={handleAboutManga}
                      onWarm={warmMangaStream}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      <footer className="relative z-10 border-t border-indigo-400/20 bg-[#04010a]/95 px-4 py-8 text-indigo-200/75 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <BrandLogo
            variant="manga"
            size="sm"
            subtitle="Cursed Manga Sanctuary • Right-to-Left"
          />
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link href="/" className="hover:text-white transition">
              Normal Book Library
            </Link>
            <span>© 2026 BHIKMANGA</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
