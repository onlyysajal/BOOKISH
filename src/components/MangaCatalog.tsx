'use client';

import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Flame, Info, Sparkles, X } from 'lucide-react';
import type { Book } from '@/lib/books';
import { getBookSeoProfile } from '@/lib/book-seo';
import { playBookOpenSound, unlockAudio } from '@/lib/page-sound';
import { CursedMangaScene } from '@/components/three/CursedMangaScene';
import Navbar from '@/components/Navbar';
import RequestBookSection from '@/components/RequestBookSection';
import { RealmTransitionOverlay } from '@/components/RealmTransitionOverlay';

interface MangaCatalogProps {
  books: Book[];
}

function MangaCard({
  book,
  onOpen,
  onAbout,
  onWarm,
}: {
  book: Book;
  onOpen: (e: React.MouseEvent<HTMLAnchorElement>, book: Book) => void;
  onAbout: (e: React.MouseEvent<HTMLButtonElement>, book: Book) => void;
  onWarm: (bookId: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(
    book.coverUrl ||
      (book.localPath
        ? `/api/cover/${encodeURIComponent(book.id)}`
        : `https://lh3.googleusercontent.com/d/${encodeURIComponent(book.id)}=w400`)
  );

  // Catch SSR-cached loads or 404 errors that completed before React hydration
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
  const volBadge = volMatch
    ? `VOL. ${volMatch[1]}`
    : chMatch
      ? `CH. ${chMatch[1].padStart(3, '0')}`
      : 'MANGA';

  return (
    <Link
      href={`/books/${book.slug}`}
      onClick={(e) => onOpen(e, book)}
      onPointerEnter={() => onWarm(book.id)}
      onTouchStart={() => onWarm(book.id)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-indigo-500/35 bg-[#0c0519]/92 shadow-[0_14px_38px_rgba(30,27,75,0.65)] transition duration-200 hover:-translate-y-1 hover:border-blue-400/75 hover:shadow-[0_0_28px_rgba(99,102,241,0.55)]"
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

        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-indigo-400/50 bg-[#0b041c]/85 px-2.5 py-0.5 text-[10px] font-black tracking-[0.18em] text-indigo-200 shadow-lg">
          <Flame className="h-3 w-3 text-blue-400" />
          {volBadge}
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
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white opacity-0 transition group-hover:opacity-100">
            <BookOpen className="h-3 w-3" /> Unseal &amp; Read RTL
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <h3 className="line-clamp-2 font-serif text-sm font-bold leading-snug text-indigo-50 group-hover:text-blue-300 transition">
          {book.title}
        </h3>
        <div className="mt-2 flex items-center justify-between text-[11px] text-indigo-300/75">
          <span>Anime &amp; Manga</span>
          <span className="font-semibold text-purple-300">Cursed Domain</span>
        </div>
      </div>
    </Link>
  );
}

export default function MangaCatalog({ books }: MangaCatalogProps) {
  const router = useRouter();
  const [aboutBook, setAboutBook] = useState<Book | null>(null);
  const [selectedSeries, setSelectedSeries] = useState<'All' | 'Spy x Family' | 'Jujutsu Kaisen'>('All');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [returningToNormal, setReturningToNormal] = useState(false);
  const [realmOrigin, setRealmOrigin] = useState<{ x: number; y: number } | null>(
    null
  );
  const navigatedRef = useRef(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warmedIdsRef = useRef<Set<string>>(new Set());

  const warmMangaStream = useCallback((bookId: string) => {
    if (warmedIdsRef.current.has(bookId)) return;
    warmedIdsRef.current.add(bookId);
    fetch(`/api/read/${encodeURIComponent(bookId)}`, {
      method: 'POST',
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { token?: string; size?: number } | null) => {
        if (!data?.token) return;
        try {
          sessionStorage.setItem(
            `bookish_read_meta_${bookId}`,
            JSON.stringify({ token: data.token, size: data.size, ts: Date.now() })
          );
        } catch {}
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      navigatedRef.current = false;
      setReturningToNormal(false);
    });
    // Load manga PDF.js engine & Volume 1 Drive metadata first before prefetching normal books
    const warmTimer = setTimeout(() => {
      import('pdfjs-dist').catch(() => {});
      if (books[0]) warmMangaStream(books[0].id);
    }, 350);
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
    // Hard fallback if soft client navigation stalls on slow networks / cache states
    fallbackTimerRef.current = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.location.assign('/');
      }
    }, 900);
  }, [router]);

  const filteredBooks = books.filter((book) => {
    if (selectedSeries === 'Spy x Family') {
      return /spy\s*x\s*family/i.test(book.title);
    }
    if (selectedSeries === 'Jujutsu Kaisen') {
      return /jujutsu\s*kaisen/i.test(book.title);
    }
    return true;
  });
  const spyCount = books.filter((b) => /spy\s*x\s*family/i.test(b.title)).length;
  const jjkCount = books.filter((b) => /jujutsu\s*kaisen/i.test(b.title)).length;

  const aboutSeo = aboutBook ? getBookSeoProfile(aboutBook) : null;

  return (
    <div className="relative min-h-screen flex flex-col bg-[#05020b] text-indigo-50">
      <CursedMangaScene paused={returningToNormal} />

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
                  src={`/api/cover/${encodeURIComponent(aboutBook.id)}`}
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
        <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-7xl px-3 pt-6 pb-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-3xl border border-indigo-400/30 bg-[#0a0417]/82 p-6 text-center shadow-[0_0_60px_rgba(79,70,229,0.35)] backdrop-blur-md sm:p-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-indigo-950/75 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-blue-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              Cursed Domain • Manga Sanctuary
            </div>
            <h1 className="font-serif text-3xl font-black tracking-tight text-white drop-shadow-[0_0_24px_rgba(99,102,241,0.65)] sm:text-5xl">
              MANGA SECTION
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-xs leading-relaxed text-indigo-200/85 sm:text-sm">
              Enter the anime archive — Spy x Family (Full Color) &amp; Jujutsu
              Kaisen Volumes 1 to 10 in ordered reading sequence.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {([
                { id: 'All', label: `All Manga (${books.length})` },
                { id: 'Spy x Family', label: `Spy x Family (${spyCount})` },
                { id: 'Jujutsu Kaisen', label: `Jujutsu Kaisen (${jjkCount})` },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedSeries(tab.id)}
                  className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                    selectedSeries === tab.id
                      ? 'border-blue-300 bg-indigo-500 text-white shadow-[0_0_16px_rgba(99,102,241,0.7)]'
                      : 'border-indigo-400/30 bg-[#0d051f]/80 text-indigo-200 hover:border-blue-400/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label="Anime Manga Collection"
          className="mx-auto max-w-7xl px-3 pb-14 sm:px-6 lg:px-8"
        >
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                {selectedSeries === 'All'
                  ? 'Spy x Family & Jujutsu Kaisen — Complete Collection'
                  : selectedSeries === 'Spy x Family'
                    ? 'Spy x Family (Full Color)'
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
        </section>
        </main>
      )}
    </div>
  );
}
